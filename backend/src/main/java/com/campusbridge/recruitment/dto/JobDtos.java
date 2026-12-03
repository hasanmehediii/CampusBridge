package com.campusbridge.recruitment.dto;

import com.campusbridge.recruitment.ApplicationStatus;
import com.campusbridge.recruitment.EmploymentType;
import com.campusbridge.recruitment.ExperienceLevel;
import com.campusbridge.recruitment.JobStatus;
import com.campusbridge.recruitment.WorkMode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class JobDtos {

    public static final int MAX_SKILLS = 15;

    private JobDtos() {
    }

    public record JobSkillRequest(@NotNull UUID skillId, boolean required, @NotNull @Min(1) @Max(3) Integer minLevel) {
    }

    /** Create or replace a job's editable fields. Salaries are whole BDT per month. Deadline is UTC. */
    public record JobRequest(
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 8000) String description,
            @NotNull EmploymentType employmentType,
            @NotNull ExperienceLevel experienceLevel,
            @NotNull WorkMode workMode,
            @NotBlank @Size(max = 120) String location,
            @PositiveOrZero Integer salaryMin,
            @PositiveOrZero Integer salaryMax,
            @NotNull Instant deadline,
            @NotNull @Size(max = MAX_SKILLS) List<@NotNull @Valid JobSkillRequest> skills) {
    }

    public record JobSkillResponse(UUID skillId, String slug, String name, boolean required, int minLevel) {
    }

    /** A job as its own organization sees it, in any status. */
    public record RecruiterJobResponse(UUID id, UUID organizationId, String title, String description,
                                       EmploymentType employmentType, ExperienceLevel experienceLevel,
                                       WorkMode workMode, String location, Integer salaryMin, Integer salaryMax,
                                       Instant deadline, JobStatus status, Instant publishedAt, Instant createdAt,
                                       Instant updatedAt, List<JobSkillResponse> skills, long applicationCount) {
    }

    /** Match summary on a job card. Null for non-students. */
    public record MatchSummary(boolean available, Integer score) {
    }

    /**
     * A published job as students and other signed-in users see it. {@code match} and {@code applicationStatus}
     * are only filled for students.
     */
    public record PublicJobResponse(UUID id, UUID organizationId, String organizationName,
                                    String organizationWebsite, String title, String description,
                                    EmploymentType employmentType, ExperienceLevel experienceLevel,
                                    WorkMode workMode, String location, Integer salaryMin, Integer salaryMax,
                                    Instant deadline, Instant publishedAt, List<JobSkillResponse> skills,
                                    MatchSummary match, UUID applicationId, ApplicationStatus applicationStatus) {
    }
}
