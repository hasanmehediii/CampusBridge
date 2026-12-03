package com.campusbridge.identity;

import com.campusbridge.common.ApiException;
import com.campusbridge.identity.dto.AuthDtos.CsrfResponse;
import com.campusbridge.identity.dto.AuthDtos.LoginRequest;
import com.campusbridge.identity.dto.AuthDtos.MeResponse;
import com.campusbridge.identity.dto.AuthDtos.RecruiterRegistrationRequest;
import com.campusbridge.identity.dto.AuthDtos.StudentRegistrationRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final AuthenticationManager authenticationManager;
    private final SessionAuthenticator sessions;
    private final LoginRateLimiter rateLimiter;

    public AuthController(AuthService authService, AuthenticationManager authenticationManager,
                          SessionAuthenticator sessions, LoginRateLimiter rateLimiter) {
        this.authService = authService;
        this.authenticationManager = authenticationManager;
        this.sessions = sessions;
        this.rateLimiter = rateLimiter;
    }

    /** Returns the session's CSRF token. Send it in {@code headerName} on every POST, PUT, PATCH and DELETE. */
    @GetMapping("/csrf")
    CsrfResponse csrf(CsrfToken token) {
        return new CsrfResponse(token.getHeaderName(), token.getToken());
    }

    @PostMapping("/register/student")
    ResponseEntity<MeResponse> registerStudent(@Valid @RequestBody StudentRegistrationRequest body,
                                               HttpServletRequest request, HttpServletResponse response) {
        UserAccount account = authService.registerStudent(body);
        return signedIn(account, request, response, HttpStatus.CREATED);
    }

    @PostMapping("/register/recruiter")
    ResponseEntity<MeResponse> registerRecruiter(@Valid @RequestBody RecruiterRegistrationRequest body,
                                                 HttpServletRequest request, HttpServletResponse response) {
        UserAccount account = authService.registerRecruiter(body);
        return signedIn(account, request, response, HttpStatus.CREATED);
    }

    @PostMapping("/login")
    MeResponse login(@Valid @RequestBody LoginRequest body, HttpServletRequest request,
                     HttpServletResponse response) {
        String email = Emails.normalize(body.email());
        if (rateLimiter.isBlocked(email)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "Too many failed sign-in attempts. Try again later");
        }
        AuthenticatedUser principal;
        try {
            principal = (AuthenticatedUser) authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(email, body.password())).getPrincipal();
        } catch (AuthenticationException ex) {
            rateLimiter.recordFailure(email);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS",
                    "Email or password is incorrect");
        }
        rateLimiter.recordSuccess(email);
        sessions.signIn(principal, request, response);
        return authService.me(principal.currentUser());
    }

    @PostMapping("/logout")
    ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        sessions.signOut(request, response);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    MeResponse me(@AuthenticationPrincipal AuthenticatedUser principal) {
        return authService.me(principal.currentUser());
    }

    private ResponseEntity<MeResponse> signedIn(UserAccount account, HttpServletRequest request,
                                                HttpServletResponse response, HttpStatus status) {
        AuthenticatedUser principal = AuthenticatedUser.from(account);
        sessions.signIn(principal, request, response);
        return ResponseEntity.status(status).body(authService.me(principal.currentUser()));
    }
}
