package com.campusbridge.assessment.dto;

import com.campusbridge.assessment.dto.AssessmentDtos.OptionView;
import com.campusbridge.learning.dto.LearningDtos.SkillRef;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Company test DTOs. Recruiter types may carry the answer key because only approved members of the owning
 * organization can read them. Student types live in {@link AssessmentDtos} and never carry it.
 */
public final class CompanyTestDtos {

    private CompanyTestDtos() {
    }

    // ---- Recruiter requests -----------------------------------------------------------------------------------

    /** Create or edit a draft test. {@code skill} is a skill slug: the topic every question of the test is filed under. */
    public record CompanyTestRequest(@NotBlank @Size(max = 160) String title,
                                     @Size(max = 20000) String descriptionMarkdown,
                                     @NotBlank @Size(max = 80) String skill,
                                     @Min(1) @Max(240) int durationMinutes,
                                     @Min(0) @Max(100) int passPercent) {
    }

    /** One multiple-choice question. Options get the keys a, b, c... in the order given. */
    public record CompanyQuestionInput(@NotBlank @Size(max = 20000) String promptMarkdown,
                                       @NotNull @Size(min = 2, max = 6) List<@NotBlank @Size(max = 1000) String> options,
                                       @Min(0) @Max(5) int correctOption,
                                       @Min(1) @Max(100) int points) {
    }

    /** Replaces the whole question list of a draft test. */
    public record CompanyQuestionsRequest(@NotNull @Size(min = 1, max = 50) List<@Valid @NotNull CompanyQuestionInput> questions) {
    }

    /** {@code expiresAt} is the last moment the candidate may start the test. */
    public record InviteRequest(@NotEmpty @Size(max = 100) List<@NotNull UUID> applicationIds,
                                @NotNull Instant expiresAt) {
    }

    // ---- Recruiter responses ----------------------------------------------------------------------------------

    public record CompanyTestSummary(UUID id, String title, SkillRef skill, String status, int durationSeconds,
                                     int passPercent, int questionCount, int totalPoints, int invitedCount,
                                     int gradedCount, Instant createdAt, Instant publishedAt) {
    }

    public record CompanyQuestionView(UUID id, int position, String promptMarkdown, int points,
                                      List<OptionView> options, String correctOptionKey) {
    }

    public record CompanyTestDetail(UUID id, String title, String descriptionMarkdown, SkillRef skill, String status,
                                    int durationSeconds, int passPercent, int questionCount, int totalPoints,
                                    Instant createdAt, Instant publishedAt, List<CompanyQuestionView> questions) {
    }

    /**
     * One invited candidate and, once they started, their attempt. {@code status} is the invitation status, with
     * EXPIRED shown as soon as an unstarted invitation passes {@code expiresAt}.
     */
    public record CompanyResult(UUID invitationId, UUID assessmentId, String assessmentTitle, UUID applicationId,
                                UUID studentId, String studentName, String status, Instant invitedAt,
                                Instant expiresAt, UUID attemptId, String attemptStatus, Instant startedAt,
                                Instant endedAt, String endedBy, String outcome, BigDecimal earned, Integer possible,
                                BigDecimal percent, int passPercent) {
    }

    // ---- Students ---------------------------------------------------------------------------------------------

    /** A company test the signed-in student was invited to. Results are their own score only. */
    public record StudentInvitation(UUID id, UUID assessmentId, UUID applicationId, String title, SkillRef skill,
                                    String organizationName, String jobTitle, int durationSeconds, int passPercent,
                                    int questionCount, String status, Instant invitedAt, Instant expiresAt,
                                    UUID attemptId, String attemptStatus, String outcome, BigDecimal percent) {
    }
}
