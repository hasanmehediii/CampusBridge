package com.campusbridge.common.audit;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.UUID;

/** Records state changes. Joins the caller's transaction so the audit row commits with the change. */
@Service
public class AuditService {

    private final AuditEventRepository repository;
    private final Clock clock;

    public AuditService(AuditEventRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void record(UUID actorId, String action, String resourceType, UUID resourceId, String detail) {
        repository.save(new AuditEvent(actorId, action, resourceType, resourceId, detail, clock.instant()));
    }
}
