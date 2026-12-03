package com.campusbridge.assessment;

import com.campusbridge.judge.SubmissionState;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * One question of an attempt, with the frozen points and everything needed to grade it.
 * Built on the server from the published assessment version; never from client input.
 */
public sealed interface GradableAnswer {

    UUID questionId();

    int points();

    /**
     * Single-choice question, keyed by option key ({@code question_options.option_key}).
     *
     * @param selectedOptionKey the student's choice, or {@code null} when unanswered
     */
    record Mcq(UUID questionId, int points, String correctOptionKey, String selectedOptionKey)
            implements GradableAnswer {

        public Mcq {
            Objects.requireNonNull(questionId, "questionId");
            Objects.requireNonNull(correctOptionKey, "correctOptionKey");
            requirePositive(points);
        }
    }

    /**
     * Coding question graded from the final submission's per-case results.
     *
     * @param state the final submission state, or {@code null} when the student never submitted
     * @param cases every test case of the frozen question version, with pass results
     */
    record Coding(UUID questionId, int points, SubmissionState state, List<CaseResult> cases)
            implements GradableAnswer {

        public Coding {
            Objects.requireNonNull(questionId, "questionId");
            requirePositive(points);
            cases = List.copyOf(cases);
            if (cases.isEmpty()) {
                throw new IllegalArgumentException("A coding question needs at least one test case");
            }
        }

        int totalWeight() {
            return cases.stream().mapToInt(CaseResult::weight).sum();
        }

        int passedWeight() {
            return cases.stream().filter(CaseResult::passed).mapToInt(CaseResult::weight).sum();
        }
    }

    record CaseResult(int weight, boolean passed) {

        public CaseResult {
            if (weight <= 0) {
                throw new IllegalArgumentException("Case weight must be positive");
            }
        }
    }

    private static void requirePositive(int points) {
        if (points <= 0) {
            throw new IllegalArgumentException("Question points must be positive");
        }
    }
}
