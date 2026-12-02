package com.campusbridge.assessment;

import java.util.Optional;

/**
 * Which graded attempts may change a student's verified skill level.
 *
 * <p>Only a fully graded, passed platform assessment creates evidence. Company assessments never
 * change verified skills by default, and a pending grade never does. A new pass never lowers an
 * existing verified level.
 */
public final class EvidencePolicy {

    public static final int MIN_LEVEL = 1;
    public static final int MAX_LEVEL = 3;

    private EvidencePolicy() {
    }

    /** The verified level this attempt proves, if any. */
    public static Optional<Integer> evidenceLevel(AssessmentType type, AttemptGrade.Outcome outcome,
                                                  int assessmentLevel) {
        requireLevel(assessmentLevel);
        if (type == AssessmentType.PLATFORM && outcome == AttemptGrade.Outcome.PASSED) {
            return Optional.of(assessmentLevel);
        }
        return Optional.empty();
    }

    /** The student's verified level after new evidence: the higher of the two. */
    public static int nextVerifiedLevel(int currentLevel, int evidenceLevel) {
        if (currentLevel < 0 || currentLevel > MAX_LEVEL) {
            throw new IllegalArgumentException("Current level must be between 0 and " + MAX_LEVEL);
        }
        requireLevel(evidenceLevel);
        return Math.max(currentLevel, evidenceLevel);
    }

    private static void requireLevel(int level) {
        if (level < MIN_LEVEL || level > MAX_LEVEL) {
            throw new IllegalArgumentException("Level must be between " + MIN_LEVEL + " and " + MAX_LEVEL);
        }
    }
}
