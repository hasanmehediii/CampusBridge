package com.campusbridge.recruitment.dto;

import com.campusbridge.matching.dto.MatchResponse;
import com.campusbridge.profile.dto.ProfileDtos.ApplicantProfileResponse;
import com.campusbridge.recruitment.ApplicationStatus;
import com.campusbridge.recruitment.RequirementSnapshot;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ApplicationDtos {

    private ApplicationDtos() {
    }

    public record ApplyRequest(@NotNull UUID cvId) {
    }

    public record StatusChangeRequest(@NotNull ApplicationStatus status) {
    }

    /** Who made a status change, without exposing recruiter identities to students. */
    public enum Actor {
        APPLICANT,
        ORGANIZATION
    }

    public record ApplicationEventResponse(ApplicationStatus fromStatus, ApplicationStatus toStatus, Actor actor,
                                           Instant createdAt) {
    }

    /** The student's own application with its timeline. Job details come from the snapshot taken on applying. */
    public record StudentApplicationResponse(UUID id, UUID jobId, String jobTitle, UUID organizationId,
                                             String organizationName, ApplicationStatus status, Instant appliedAt,
                                             Instant updatedAt, UUID cvId, boolean withdrawable,
                                             List<ApplicationEventResponse> events) {
    }

    /** One row of a job's applicant list. The match uses the requirements snapshot and current verified skills. */
    public record ApplicantSummaryResponse(UUID id, UUID studentId, String studentName, ApplicationStatus status,
                                           Instant appliedAt, Instant updatedAt, boolean matchAvailable,
                                           Integer matchScore) {
    }

    public record RecruiterApplicationResponse(UUID id, UUID jobId, String jobTitle, ApplicationStatus status,
                                               Instant appliedAt, Instant updatedAt,
                                               ApplicantProfileResponse applicant, MatchResponse match,
                                               RequirementSnapshot requirements,
                                               List<ApplicationEventResponse> events,
                                               List<ApplicationStatus> allowedStatuses) {
    }
}
