package com.campusbridge.admin;

import com.campusbridge.identity.AuthService;
import com.campusbridge.identity.UserAccountRepository;
import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import com.campusbridge.organization.OrganizationService;
import com.campusbridge.profile.CvService;
import com.campusbridge.profile.ProfileService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class DemoSeedRunnerIntegrationTest extends IntegrationTest {

    private static final String PASSWORD = "demo-password-for-tests";

    @Autowired AuthService auth;
    @Autowired ProfileService profiles;
    @Autowired CvService cvs;
    @Autowired OrganizationService organizations;
    @Autowired UserAccountRepository users;
    @Autowired TransactionTemplate tx;

    private DemoSeedRunner runner(String password) {
        return new DemoSeedRunner(auth, profiles, cvs, organizations, users, jdbc, tx, password);
    }

    @Test
    void seedsLabeledDemoAccountsOnceAndApprovesOrganizations() throws Exception {
        auth.createAdmin("admin@example.com", "admin-password-123", "Admin");

        runner(PASSWORD).run(new DefaultApplicationArguments());
        runner(PASSWORD).run(new DefaultApplicationArguments());

        int demoUsers = DemoSeedRunner.STUDENTS.size() + DemoSeedRunner.ORGANIZATIONS.size();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM users WHERE email LIKE '%@demo.campusbridge.local'",
                Integer.class)).isEqualTo(demoUsers);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM users WHERE email LIKE '%@demo.campusbridge.local' "
                + "AND display_name NOT LIKE '%(Demo)'", Integer.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM organizations WHERE status = 'APPROVED'", Integer.class))
                .isEqualTo(3);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM organizations WHERE status = 'PENDING'", Integer.class))
                .isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM organizations WHERE name NOT LIKE '%(Demo)'",
                Integer.class)).isZero();

        ApiClient student = client();
        student.login(DemoSeedRunner.email("nadia"), PASSWORD).andExpect(status().isOk());
        student.get("/api/v1/students/me").andExpect(status().isOk())
                .andExpect(jsonPath("$.university").value("Demo University of Technology"));
        String cvs = student.get("/api/v1/students/me/cvs").andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].fileName").value("nadia-demo-cv.pdf"))
                .andReturn().getResponse().getContentAsString();
        String cvId = com.jayway.jsonpath.JsonPath.read(cvs, "$[0].id");
        byte[] pdf = student.get("/api/v1/cvs/" + cvId).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        String text = new String(pdf, java.nio.charset.StandardCharsets.US_ASCII);
        assertThat(text).startsWith("%PDF-1.4").contains("SYNTHETIC DEMO CV").endsWith("%%EOF\n");
        int startxref = Integer.parseInt(text.substring(text.lastIndexOf("startxref\n") + 10,
                text.lastIndexOf("\n%%EOF")));
        assertThat(text.substring(startxref)).startsWith("xref");
        String[] entries = text.substring(startxref).split("\n");
        for (int obj = 1; obj <= 5; obj++) {
            int offset = Integer.parseInt(entries[2 + obj].substring(0, 10));
            assertThat(text.substring(offset)).as("xref entry %d", obj).startsWith(obj + " 0 obj");
        }
        assertThat(jdbc.queryForObject("SELECT count(*) FROM cv_files", Integer.class))
                .isEqualTo(DemoSeedRunner.STUDENTS.size());

        ApiClient recruiter = client();
        recruiter.login(DemoSeedRunner.email("hr.lumen"), PASSWORD).andExpect(status().isOk())
                .andExpect(jsonPath("$.organizations[0].status").value("APPROVED"));
    }

    @Test
    void skipsWithoutAStrongPasswordAndLeavesOrganizationsPendingWithoutAnAdmin() throws Exception {
        runner("short").run(new DefaultApplicationArguments());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM users", Integer.class)).isZero();

        runner(PASSWORD).run(new DefaultApplicationArguments());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM organizations WHERE status <> 'PENDING'", Integer.class))
                .isZero();
    }
}
