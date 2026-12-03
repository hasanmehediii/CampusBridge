package com.campusbridge.identity;

import com.campusbridge.identity.dto.AuthDtos;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Creates the first administrator from {@code CAMPUSBRIDGE_ADMIN_EMAIL} and {@code CAMPUSBRIDGE_ADMIN_PASSWORD}
 * when both are set and the email is unused. There is no default password and no admin self-registration.
 */
@Component
@org.springframework.core.annotation.Order(0)
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final AuthService authService;
    private final UserAccountRepository users;
    private final String email;
    private final String password;

    public AdminBootstrap(AuthService authService, UserAccountRepository users,
                          @Value("${campusbridge.admin.email:}") String email,
                          @Value("${campusbridge.admin.password:}") String password) {
        this.authService = authService;
        this.users = users;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() || password.isBlank()) {
            return;
        }
        if (password.length() < AuthDtos.PASSWORD_MIN) {
            log.warn("Admin bootstrap skipped: the admin password must have at least {} characters",
                    AuthDtos.PASSWORD_MIN);
            return;
        }
        if (users.existsByEmail(Emails.normalize(email))) {
            return;
        }
        authService.createAdmin(email, password, "Platform administrator");
        log.info("Created the bootstrap administrator account");
    }
}
