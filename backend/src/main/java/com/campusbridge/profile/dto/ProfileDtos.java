package com.campusbridge.profile.dto;

import com.campusbridge.common.ValidationPatterns;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class ProfileDtos {

    private ProfileDtos() {
    }

    /** The student's own private profile. CGPA is shown to the student only and never used in matching. */
    public record StudentProfileResponse(UUID userId, String email, String fullName, String university,
                                         String degree, String department, Integer semester,
                                         Integer graduationYear, BigDecimal cgpa, String githubUrl,
                                         String portfolioUrl, String bio, Instant updatedAt) {
    }

    /** What an organization sees about an applicant. No CGPA; shared only for that organization's applications. */
    public record ApplicantProfileResponse(UUID studentId, String fullName, String email, String university,
                                           String degree, String department, Integer semester,
                                           Integer graduationYear, String githubUrl, String portfolioUrl,
                                           String bio) {
    }

    /**
     * Replaces every editable field. Send the full form; a null optional field clears it.
     */
    public record UpdateStudentProfileRequest(
            @NotBlank @Size(max = 120) String fullName,
            @Size(max = 160) String university,
            @Size(max = 120) String degree,
            @Size(max = 120) String department,
            @Min(1) @Max(16) Integer semester,
            @Min(1990) @Max(2100) Integer graduationYear,
            @DecimalMin("0.00") @DecimalMax("4.00") @Digits(integer = 1, fraction = 2) BigDecimal cgpa,
            @Size(max = 300) @Pattern(regexp = ValidationPatterns.HTTP_URL, message = "must be an http(s) URL")
            String githubUrl,
            @Size(max = 300) @Pattern(regexp = ValidationPatterns.HTTP_URL, message = "must be an http(s) URL")
            String portfolioUrl,
            @Size(max = 2000) String bio) {
    }
}
