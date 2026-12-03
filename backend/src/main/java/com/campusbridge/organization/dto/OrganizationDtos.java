package com.campusbridge.organization.dto;

import com.campusbridge.common.ValidationPatterns;
import com.campusbridge.organization.MemberRole;
import com.campusbridge.organization.Organization;
import com.campusbridge.organization.OrganizationStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class OrganizationDtos {

    private OrganizationDtos() {
    }

    public record OrganizationResponse(UUID id, String name, String website, String description,
                                       OrganizationStatus status, Instant createdAt, Instant approvedAt) {

        public static OrganizationResponse from(Organization org) {
            return new OrganizationResponse(org.getId(), org.getName(), org.getWebsite(), org.getDescription(),
                    org.getStatus(), org.getCreatedAt(), org.getApprovedAt());
        }
    }

    /** One organization the signed-in recruiter belongs to, as listed in /auth/me. */
    public record MembershipResponse(UUID organizationId, String name, OrganizationStatus status,
                                     MemberRole memberRole) {
    }

    public record UpdateOrganizationRequest(
            @NotBlank @Size(max = 160) String name,
            @Size(max = 300) @Pattern(regexp = ValidationPatterns.HTTP_URL, message = "must be an http(s) URL")
            String website,
            @Size(max = 2000) String description) {
    }

    public record ChangeOrganizationStatusRequest(@NotNull OrganizationStatus status) {
    }
}
