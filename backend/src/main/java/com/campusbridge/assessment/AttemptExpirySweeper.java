package com.campusbridge.assessment;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.util.UUID;

/**
 * Grades attempts the student abandoned after their deadline. Each attempt is graded in its own transaction, so
 * one failure does not stop the rest. Attempts are also finished on their next access, so the sweep only catches
 * the ones nobody opens again.
 */
@Component
public class AttemptExpirySweeper {

    private static final Logger log = LoggerFactory.getLogger(AttemptExpirySweeper.class);
    private static final int BATCH = 100;

    private final AssessmentRepository repository;
    private final AssessmentService service;
    private final Clock clock;

    public AttemptExpirySweeper(AssessmentRepository repository, AssessmentService service, Clock clock) {
        this.repository = repository;
        this.service = service;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${campusbridge.assessment.expiry-sweep-ms:60000}",
            initialDelayString = "${campusbridge.assessment.expiry-sweep-ms:60000}")
    public void sweep() {
        int finished = 0;
        for (UUID id : repository.expiredOpenAttempts(clock.instant(), BATCH)) {
            try {
                finished += service.finishExpired(id) ? 1 : 0;
            } catch (RuntimeException e) {
                log.error("Expired attempt {} could not be graded", id, e);
            }
        }
        if (finished > 0) {
            log.info("Graded {} expired attempts", finished);
        }
    }
}
