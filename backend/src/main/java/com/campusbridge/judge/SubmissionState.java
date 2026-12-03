package com.campusbridge.judge;

/**
 * Lifecycle and verdict of a code submission, as defined in docs/ARCHITECTURE.md section 8.
 */
public enum SubmissionState {
    QUEUED,
    RUNNING,
    ACCEPTED,
    WRONG_ANSWER,
    TIME_LIMIT,
    MEMORY_LIMIT,
    COMPILE_ERROR,
    RUNTIME_ERROR,
    INFRA_ERROR;

    /** True once the judge produced a verdict about the student's code. */
    public boolean isVerdict() {
        return this != QUEUED && this != RUNNING && this != INFRA_ERROR;
    }
}
