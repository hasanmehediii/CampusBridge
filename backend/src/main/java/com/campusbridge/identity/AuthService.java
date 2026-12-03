package com.campusbridge.identity;

import com.campusbridge.common.ApiException;
import com.campusbridge.identity.dto.AuthDtos;
import com.campusbridge.identity.dto.AuthDtos.MeResponse;
import com.campusbridge.identity.dto.AuthDtos.RecruiterRegistrationRequest;
import com.campusbridge.identity.dto.AuthDtos.StudentRegistrationRequest;
import com.campusbridge.organization.OrganizationService;
import com.campusbridge.organization.dto.OrganizationDtos.MembershipResponse;
import com.campusbridge.profile.ProfileService;
import com.campusbridge.common.audit.AuditService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.List;

/** Registration and the /auth/me view. Session handling lives in {@link SessionAuthenticator}. */
@Service
public class AuthService {

    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;
    private final ProfileService profiles;
    private final OrganizationService organizations;
    private final AuditService audit;
    private final Clock clock;

    public AuthService(UserAccountRepository users, PasswordEncoder passwordEncoder, ProfileService profiles,
                       OrganizationService organizations, AuditService audit, Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.profiles = profiles;
        this.organizations = organizations;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional
    public UserAccount registerStudent(StudentRegistrationRequest request) {
        UserAccount account = createAccount(request.email(), request.password(), request.fullName(), Role.STUDENT);
        profiles.createInitial(account.getId());
        audit.record(account.getId(), "STUDENT_REGISTERED", "USER", account.getId(), null);
        return account;
    }

    @Transactional
    public UserAccount registerRecruiter(RecruiterRegistrationRequest request) {
        UserAccount account = createAccount(request.email(), request.password(), request.fullName(),
                Role.RECRUITER);
        organizations.createPending(request.organizationName().strip(), blankToNull(request.organizationWebsite()),
                blankToNull(request.organizationDescription()), account.getId());
        audit.record(account.getId(), "RECRUITER_REGISTERED", "USER", account.getId(), null);
        return account;
    }

    /** Creates an admin. Only the bootstrap runner calls this; there is no admin self-registration route. */
    @Transactional
    public UserAccount createAdmin(String email, String password, String displayName) {
        UserAccount account = createAccount(email, password, displayName, Role.ADMIN);
        audit.record(null, "ADMIN_BOOTSTRAPPED", "USER", account.getId(), null);
        return account;
    }

    @Transactional(readOnly = true)
    public MeResponse me(CurrentUser user) {
        UserAccount account = users.findById(user.id())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Please sign in"));
        var memberships = account.getRole() == Role.RECRUITER ? organizations.membershipsOf(account.getId())
                : List.<MembershipResponse>of();
        return new MeResponse(account.getId(), account.getEmail(), account.getDisplayName(), account.getRole(),
                memberships);
    }

    private UserAccount createAccount(String rawEmail, String password, String displayName, Role role) {
        String email = Emails.normalize(rawEmail);
        if (password.getBytes(StandardCharsets.UTF_8).length > AuthDtos.PASSWORD_MAX) {
            throw ApiException.badRequest("PASSWORD_TOO_LONG", "The password is too long");
        }
        if (users.existsByEmail(email)) {
            throw ApiException.conflict("EMAIL_TAKEN", "An account with this email already exists");
        }
        UserAccount account = new UserAccount(email, passwordEncoder.encode(password), displayName.strip(), role,
                clock.instant());
        return users.saveAndFlush(account);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
