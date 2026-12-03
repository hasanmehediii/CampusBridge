package com.campusbridge.identity;

import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthFlowIntegrationTest extends IntegrationTest {

    @Test
    void csrfEndpointReturnsHeaderNameAndToken() throws Exception {
        client().get("/api/v1/auth/csrf")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.headerName").value("X-CSRF-TOKEN"))
                .andExpect(jsonPath("$.token", notNullValue()));
    }

    @Test
    void mutationsWithoutCsrfTokenAreRejected() throws Exception {
        client().postWithoutCsrf("/api/v1/auth/register/student", """
                        {"email":"a@example.com","password":"correct-horse-battery","fullName":"A"}
                        """)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"))
                .andExpect(jsonPath("$.requestId", notNullValue()));
        assertThat(jdbc.queryForObject("select count(*) from users", Integer.class)).isZero();
    }

    @Test
    void studentRegistersIsSignedInAndCanSignOut() throws Exception {
        ApiClient student = client();
        student.registerStudent("Rafi@Example.com", "Rafi Ahmed")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("rafi@example.com"))
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.organizations").isEmpty());

        student.get("/api/v1/auth/me").andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Rafi Ahmed"));
        student.get("/api/v1/students/me").andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Rafi Ahmed"));

        String hash = jdbc.queryForObject("select password_hash from users", String.class);
        assertThat(hash).startsWith("$2").doesNotContain("correct-horse-battery");

        student.post("/api/v1/auth/logout", null).andExpect(status().isNoContent());
        student.get("/api/v1/auth/me").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    void duplicateEmailIsRejectedIgnoringCase() throws Exception {
        client().registerStudent("dup@example.com", "First").andExpect(status().isCreated());
        client().registerStudent("DUP@example.com", "Second")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_TAKEN"));
        assertThat(jdbc.queryForObject("select count(*) from users", Integer.class)).isOne();
    }

    @Test
    void validationErrorsListFields() throws Exception {
        client().post("/api/v1/auth/register/student", """
                        {"email":"not-an-email","password":"short","fullName":""}
                        """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("email")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("password")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("fullName")));
    }

    @Test
    void loginRotatesSessionAndRejectsWrongPasswordGenerically() throws Exception {
        client().registerStudent("login@example.com", "Login Student").andExpect(status().isCreated());

        ApiClient browser = client();
        browser.login("login@example.com", "wrong-password-123")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
        browser.login("nobody@example.com", "wrong-password-123")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Email or password is incorrect"));

        String before = browser.session().getId();
        browser.login("LOGIN@example.com", "correct-horse-battery")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(header().exists("X-Request-Id"));
        assertThat(browser.session().getId()).isNotEqualTo(before);
        browser.get("/api/v1/auth/me").andExpect(status().isOk());
    }

    @Test
    void repeatedFailedLoginsAreRateLimited() throws Exception {
        client().registerStudent("limited@example.com", "Limited").andExpect(status().isCreated());
        ApiClient attacker = client();
        for (int i = 0; i < LoginRateLimiter.MAX_FAILURES; i++) {
            attacker.login("limited@example.com", "wrong-password-123").andExpect(status().isUnauthorized());
        }
        attacker.login("limited@example.com", "correct-horse-battery")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));
    }

    @Test
    void rolesAreEnforced() throws Exception {
        ApiClient student = client();
        student.registerStudent("role-student@example.com", "Student").andExpect(status().isCreated());
        student.get("/api/v1/admin/organizations").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        ApiClient recruiter = client();
        recruiter.registerRecruiter("role-recruiter@example.com", "Acme Labs").andExpect(status().isCreated());
        recruiter.get("/api/v1/students/me").andExpect(status().isForbidden());
        recruiter.get("/api/v1/admin/organizations").andExpect(status().isForbidden());

        client().get("/api/v1/students/me").andExpect(status().isUnauthorized());
    }

    @Test
    void clientCannotChooseItsRole() throws Exception {
        client().post("/api/v1/auth/register/student", """
                        {"email":"sneaky@example.com","password":"correct-horse-battery","fullName":"S","role":"ADMIN"}
                        """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("STUDENT"));
    }
}
