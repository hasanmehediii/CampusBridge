package com.campusbridge.profile;

import com.campusbridge.common.ApiException;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.IdentityService;
import com.campusbridge.identity.Role;
import com.campusbridge.profile.dto.ProfileDtos.ApplicantProfileResponse;
import com.campusbridge.profile.dto.ProfileDtos.StudentProfileResponse;
import com.campusbridge.profile.dto.ProfileDtos.UpdateStudentProfileRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.UUID;

/** Private student academic profile. Only the owning student reads or writes it here. */
@Service
public class ProfileService {

    private final StudentProfileRepository profiles;
    private final IdentityService identity;
    private final Clock clock;

    public ProfileService(StudentProfileRepository profiles, IdentityService identity, Clock clock) {
        this.profiles = profiles;
        this.identity = identity;
        this.clock = clock;
    }

    /** Creates the empty profile row. Called inside student registration. */
    @Transactional
    public void createInitial(UUID studentId) {
        profiles.save(new StudentProfile(studentId, clock.instant()));
    }

    @Transactional(readOnly = true)
    public StudentProfileResponse getOwn(CurrentUser user) {
        return toResponse(requireOwn(user));
    }

    @Transactional
    public StudentProfileResponse updateOwn(CurrentUser user, UpdateStudentProfileRequest request) {
        StudentProfile profile = requireOwn(user);
        identity.rename(user.id(), request.fullName());
        profile.update(clean(request.university()), clean(request.degree()), clean(request.department()),
                request.semester(), request.graduationYear(), request.cgpa(), clean(request.githubUrl()),
                clean(request.portfolioUrl()), clean(request.bio()), clock.instant());
        profiles.flush();
        return toResponse(profile);
    }

    /**
     * For the recruitment module only: the profile an applicant shares with the organization they applied to. The
     * caller must already have checked that the recruiter may see this application. CGPA is left out.
     */
    @Transactional(readOnly = true)
    public ApplicantProfileResponse applicantView(UUID studentId) {
        StudentProfile p = profiles.findById(studentId).orElseThrow(() -> ApiException.notFound("Student profile"));
        var account = identity.get(studentId);
        return new ApplicantProfileResponse(p.getUserId(), account.displayName(), account.email(), p.getUniversity(),
                p.getDegree(), p.getDepartment(), p.getSemester(), p.getGraduationYear(), p.getGithubUrl(),
                p.getPortfolioUrl(), p.getBio());
    }

    private StudentProfile requireOwn(CurrentUser user) {
        if (!user.is(Role.STUDENT)) {
            throw ApiException.forbidden("Only students have a student profile");
        }
        return profiles.findById(user.id()).orElseThrow(() -> ApiException.notFound("Student profile"));
    }

    private StudentProfileResponse toResponse(StudentProfile p) {
        var account = identity.get(p.getUserId());
        return new StudentProfileResponse(p.getUserId(), account.email(), account.displayName(), p.getUniversity(),
                p.getDegree(), p.getDepartment(), p.getSemester(), p.getGraduationYear(), p.getCgpa(),
                p.getGithubUrl(), p.getPortfolioUrl(), p.getBio(), p.getUpdatedAt());
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
