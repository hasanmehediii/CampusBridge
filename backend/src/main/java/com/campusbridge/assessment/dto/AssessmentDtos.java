package com.campusbridge.assessment.dto;

import com.campusbridge.learning.dto.LearningDtos.SkillRef;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Student-facing assessment DTOs. Shapes match docs/openapi.yaml and frontend/src/features/assessments/types.ts.
 * No type here carries an answer key, a correct flag per question, an explanation or a hidden case: results give
 * the score only, so a retake cannot be used to find the key.
 */
public final class AssessmentDtos {

    private AssessmentDtos() {
    }

    /**
     * The signed-in student's standing on one test.
     *
     * @param state NOT_STARTED, IN_PROGRESS, PASSED or FAILED (the latest graded attempt failed)
     * @param retakeAvailableAt when a failed test may be started again; null when it can start now
     */
    public record StudentStanding(String state, UUID openAttemptId, UUID lastAttemptId, BigDecimal bestPercent,
                                  int attemptCount, Instant retakeAvailableAt) {
    }

    public record AssessmentSummary(UUID id, String title, SkillRef skill, int level, int durationSeconds,
                                    int passPercent, int questionCount, int totalPoints, StudentStanding standing) {
    }

    /** {@code type} is PLATFORM or COMPANY; a company test has level 0 and is shown only to invited students. */
    public record AssessmentDetail(UUID id, String type, String title, String descriptionMarkdown, SkillRef skill,
                                   int level, int durationSeconds, int passPercent, int questionCount, int totalPoints,
                                   StudentStanding standing) {
    }

    /** {@code level} is 0 for a company test. */
    public record AssessmentRef(UUID id, String type, String title, SkillRef skill, int level, int passPercent) {
    }

    public record OptionView(String key, String label) {
    }

    /** One question as the candidate sees it, with their saved choice. */
    public record AttemptQuestion(UUID id, int position, String kind, String label, int points,
                                  String promptMarkdown, List<OptionView> options, String selectedOptionKey) {
    }

    /**
     * An attempt as the candidate sees it. {@code serverNow} lets the client correct its countdown.
     * Questions are empty once the attempt has ended.
     */
    public record AttemptView(UUID id, AssessmentRef assessment, String status, Instant startedAt,
                              Instant deadlineAt, Instant serverNow, List<AttemptQuestion> questions) {
    }

    public record SaveAnswerRequest(@NotBlank @Size(max = 16) String optionKey) {
    }

    public record SavedAnswer(UUID questionId, String optionKey, Instant savedAt) {
    }

    /** The verified evidence a passed platform attempt created, and the student's verified level after it. */
    public record EvidenceRef(SkillRef skill, int level, int verifiedLevel) {
    }

    /** Score only. Which questions were right is not shown, so the answer key stays private across retakes. */
    public record AttemptResult(UUID id, AssessmentRef assessment, String status, String outcome,
                                BigDecimal earned, int possible, BigDecimal percent, int answeredCount,
                                int questionCount, Instant startedAt, Instant endedAt, String endedBy,
                                Instant gradedAt, EvidenceRef evidence, Instant retakeAvailableAt) {
    }

    public record EvidenceItem(UUID id, SkillRef skill, int level, BigDecimal percent, UUID assessmentId,
                               String assessmentTitle, UUID attemptId, Instant createdAt) {
    }
}
