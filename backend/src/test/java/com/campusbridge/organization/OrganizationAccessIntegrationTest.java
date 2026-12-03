package com.campusbridge.organization;

import com.campusbridge.identity.AuthService;
import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class OrganizationAccessIntegrationTest extends IntegrationTest {

    private static final String ADMIN_PASSWORD = "admin-password-123";

    @Autowired
    private AuthService authService;

    @Autowired
    private OrganizationService organizationService;

    private ApiClient admin;

    @BeforeEach
    void signInAdmin() throws Exception {
        authService.createAdmin("admin@example.com", ADMIN_PASSWORD, "Admin");
        admin = client();
        admin.login("admin@example.com", ADMIN_PASSWORD).andExpect(status().isOk());
    }

    private String registerRecruiter(ApiClient recruiter, String email, String org) throws Exception {
        String body = recruiter.registerRecruiter(email, org)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("RECRUITER"))
                .andExpect(jsonPath("$.organizations[0].status").value("PENDING"))
                .andExpect(jsonPath("$.organizations[0].memberRole").value("OWNER"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.organizations[0].organizationId");
    }

    @Test
    void recruiterRegistrationCreatesPendingOrganizationThatOnlyAdminCanApprove() throws Exception {
        ApiClient recruiter = client();
        String orgId = registerRecruiter(recruiter, "hr@acme.example", "Acme Labs");

        recruiter.get("/api/v1/organizations/" + orgId).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));
        recruiter.patch("/api/v1/admin/organizations/" + orgId + "/status", """
                {"status":"APPROVED"}
                """).andExpect(status().isForbidden());

        admin.get("/api/v1/admin/organizations?status=PENDING").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].ownerEmail").value("hr@acme.example"));
        admin.patch("/api/v1/admin/organizations/" + orgId + "/status", """
                        {"status":"APPROVED"}
                        """).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.approvedAt").isNotEmpty());

        recruiter.get("/api/v1/auth/me").andExpect(jsonPath("$.organizations[0].status").value("APPROVED"));
        assertThat(jdbc.queryForObject(
                "select detail from audit_events where action = 'ORGANIZATION_STATUS_CHANGED'", String.class))
                .isEqualTo("PENDING->APPROVED");
    }

    @Test
    void invalidStatusTransitionsConflict() throws Exception {
        String orgId = registerRecruiter(client(), "hr@beta.example", "Beta Soft");
        admin.patch("/api/v1/admin/organizations/" + orgId + "/status", """
                        {"status":"SUSPENDED"}
                        """).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_TRANSITION"));
        admin.patch("/api/v1/admin/organizations/" + orgId + "/status", """
                {"status":"BOGUS"}
                """).andExpect(status().isBadRequest());
    }

    @Test
    void otherOrganizationsAreInvisibleToRecruitersAndStudents() throws Exception {
        ApiClient alice = client();
        String aliceOrg = registerRecruiter(alice, "alice@acme.example", "Acme Labs");
        ApiClient bob = client();
        registerRecruiter(bob, "bob@other.example", "Other Corp");

        bob.get("/api/v1/organizations/" + aliceOrg).andExpect(status().isNotFound());
        bob.patch("/api/v1/organizations/" + aliceOrg, """
                {"name":"Hijacked"}
                """).andExpect(status().isNotFound());

        ApiClient student = client();
        student.registerStudent("student@example.com", "Student").andExpect(status().isCreated());
        student.get("/api/v1/organizations/" + aliceOrg).andExpect(status().isForbidden());

        alice.patch("/api/v1/organizations/" + aliceOrg, """
                        {"name":"Acme Labs Ltd","website":"https://acme.example","description":"Fictional company"}
                        """).andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Acme Labs Ltd"));
        assertThat(jdbc.queryForObject("select name from organizations where id = ?::uuid", String.class, aliceOrg))
                .isEqualTo("Acme Labs Ltd");
    }

    @Test
    void approvedMembershipIsRequiredForOrganizationWork() throws Exception {
        ApiClient recruiter = client();
        String orgId = registerRecruiter(recruiter, "gate@acme.example", "Gate Inc");
        var me = JsonPath.read(recruiter.get("/api/v1/auth/me").andReturn().getResponse().getContentAsString(),
                "$.id").toString();
        var user = new com.campusbridge.identity.CurrentUser(java.util.UUID.fromString(me),
                com.campusbridge.identity.Role.RECRUITER);
        var id = java.util.UUID.fromString(orgId);

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> organizationService.requireApprovedMember(id, user))
                .hasMessageContaining("approve");
        admin.patch("/api/v1/admin/organizations/" + orgId + "/status", """
                {"status":"APPROVED"}
                """).andExpect(status().isOk());
        assertThat(organizationService.requireApprovedMember(id, user).getStatus())
                .isEqualTo(OrganizationStatus.APPROVED);
    }
}
