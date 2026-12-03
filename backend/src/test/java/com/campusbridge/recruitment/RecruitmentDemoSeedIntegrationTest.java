package com.campusbridge.recruitment;

import com.campusbridge.admin.DemoSeedRunner;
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

import java.time.Clock;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class RecruitmentDemoSeedIntegrationTest extends IntegrationTest {

    private static final String PASSWORD = "demo-password-for-tests";

    @Autowired AuthService auth;
    @Autowired ProfileService profiles;
    @Autowired CvService cvs;
    @Autowired OrganizationService organizations;
    @Autowired UserAccountRepository users;
    @Autowired TransactionTemplate tx;
    @Autowired JobService jobService;
    @Autowired JobRepository jobRepository;
    @Autowired Clock clock;

    private RecruitmentDemoSeed seed() {
        return new RecruitmentDemoSeed(jobService, jobRepository, organizations, jdbc, tx, clock);
    }

    @Test
    void seedsSevenSkillsAndEightLabeledPublishedJobsOnce() throws Exception {
        auth.createAdmin("admin@example.com", "admin-password-123", "Admin");
        new DemoSeedRunner(auth, profiles, cvs, organizations, users, jdbc, tx, PASSWORD)
                .run(new DefaultApplicationArguments());

        assertThat(seed().seed()).isEqualTo(RecruitmentDemoSeed.JOBS.size());
        assertThat(seed().seed()).isZero();

        assertThat(jdbc.queryForObject("SELECT count(*) FROM skills", Integer.class)).isEqualTo(7);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM jobs WHERE status = 'PUBLISHED'", Integer.class))
                .isEqualTo(8);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM jobs WHERE description NOT LIKE '%Fictional demo vacancy%'",
                Integer.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT count(DISTINCT org_id) FROM jobs", Integer.class)).isEqualTo(3);

        ApiClient student = client();
        student.login("nadia@" + DemoSeedRunner.DOMAIN, PASSWORD).andExpect(status().isOk());
        student.get("/api/v1/jobs").andExpect(jsonPath("$.total").value(8));
        student.get("/api/v1/jobs?skill=networking").andExpect(jsonPath("$.total").value(2));
        student.get("/api/v1/skills").andExpect(jsonPath("$.length()").value(7));
    }

    @Test
    void createsNothingWithoutApprovedDemoOrganizations() {
        assertThat(seed().seed()).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM jobs", Integer.class)).isZero();
    }
}
