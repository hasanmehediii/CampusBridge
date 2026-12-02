package com.campusbridge.assessment;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Result of grading an attempt.
 *
 * <p>When {@code outcome} is {@link Outcome#PENDING}, at least one coding answer is still queued or
 * hit an infrastructure error. Pending answers count as zero in {@code earned} and {@code percent}
 * until regraded, and the attempt must not create skill evidence.
 */
public record AttemptGrade(
        List<QuestionGrade> questions,
        BigDecimal earned,
        int possible,
        BigDecimal percent,
        Outcome outcome,
        String graderVersion) {

    public AttemptGrade {
        questions = List.copyOf(questions);
    }

    public enum Outcome {
        PASSED,
        FAILED,
        PENDING
    }

    public enum Status {
        GRADED,
        PENDING
    }

    public record QuestionGrade(UUID questionId, BigDecimal earned, int possible, Status status) {
    }
}
