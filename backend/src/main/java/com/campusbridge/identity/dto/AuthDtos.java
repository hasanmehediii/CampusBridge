package com.campusbridge.identity.dto;

import com.campusbridge.common.ValidationPatterns;
import com.campusbridge.identity.Role;
import com.campusbridge.organization.dto.OrganizationDtos.MembershipResponse;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public final class AuthDtos {

    public static final int PASSWORD_MIN = 10;
    public static final int PASSWORD_MAX = 72;

    private AuthDtos() {
    }

    public record CsrfResponse(String headerName, String token) {
    }

    public record LoginRequest(@NotBlank @Size(max = 254) String email,
                               @NotBlank @Size(max = PASSWORD_MAX) String password) {
    }

    public record StudentRegistrationRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = PASSWORD_MIN, max = PASSWORD_MAX) String password,
            @NotBlank @Size(max = 120) String fullName) {
    }

    /** Creates a recruiter and a PENDING organization they own. Only an admin can approve it. */
    public record RecruiterRegistrationRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = PASSWORD_MIN, max = PASSWORD_MAX) String password,
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Size(max = 160) String organizationName,
            @Size(max = 300) @Pattern(regexp = ValidationPatterns.HTTP_URL, message = "must be an http(s) URL")
            String organizationWebsite,
            @Size(max = 2000) String organizationDescription) {
    }

    /** The signed-in user. {@code organizations} is empty for students and admins. */
    public record MeResponse(UUID id, String email, String displayName, Role role,
                             List<MembershipResponse> organizations) {
    }
}
