package com.campusbridge.recruitment;

import com.campusbridge.identity.AuthService;
import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Jobs, matching and applications against PostgreSQL, through the real session, CSRF and role checks. */
class RecruitmentIntegrationTest extends IntegrationTest {

    private static final String ADMIN_PASSWORD = "admin-password-123";
    private static final byte[] PDF = "%PDF-1.4\n% synthetic test CV\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);

    @Autowired
    private AuthService authService;

    @Autowired
    private ApplicationService applicationService;

    @Autowired
    private TransactionTemplate tx;

    private ApiClient admin;
    private UUID javaSkill;
    private UUID sqlSkill;
    private UUID gitSkill;

    @BeforeEach
    void setUp() throws Exception {
        authService.createAdmin("admin@example.com", ADMIN_PASSWORD, "Admin");
        admin = client();
        admin.login("admin@example.com", ADMIN_PASSWORD).andExpect(status().isOk());
        javaSkill = skill("java", "Java");
        sqlSkill = skill("sql", "SQL");
        gitSkill = skill("git", "Git");
    }

    // ---- Helpers ----------------------------------------------------------------------------------------------

    private UUID skill(String slug, String name) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO skills (id, slug, name, category, created_at) VALUES (?, ?, ?, 'Test', now())", id,
                slug, name);
        return id;
    }

    private record Recruiter(ApiClient client, String orgId) {
    }

    private Recruiter recruiter(String email, String org, boolean approve) throws Exception {
        ApiClient c = client();
        String body = c.registerRecruiter(email, org).andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString();
        String orgId = JsonPath.read(body, "$.organizations[0].organizationId");
        if (approve) {
            admin.patch("/api/v1/admin/organizations/" + orgId + "/status", """
                    {"status":"APPROVED"}
                    """).andExpect(status().isOk());
        }
        return new Recruiter(c, orgId);
    }

    private record Student(ApiClient client, UUID id, String cvId) {
    }

    private Student student(String email) throws Exception {
        ApiClient c = client();
        String me = c.registerStudent(email, "Student " + email).andExpect(status().isCreated()).andReturn()
                .getResponse().getContentAsString();
        String cv = c.upload("/api/v1/students/me/cvs", "cv.pdf", "application/pdf", PDF)
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new Student(c, UUID.fromString(JsonPath.read(me, "$.id")), JsonPath.read(cv, "$.id"));
    }

    /** Test-only stand-in for verified evidence, which the assessment module will write in production. */
    private void verify(Student s, UUID skillId, int level) {
        jdbc.update("""
                INSERT INTO student_skills (student_id, skill_id, declared_level, verified_level, evidence_at, updated_at)
                VALUES (?, ?, 0, ?, now(), now())
                """, s.id(), skillId, level);
    }

    private static String jobJson(String title, Instant deadline, String skills) {
        return """
                {"title":"%s","description":"Build and test REST services.","employmentType":"FULL_TIME",
                 "experienceLevel":"ENTRY","workMode":"HYBRID","location":"Dhaka","salaryMin":30000,
                 "salaryMax":45000,"deadline":"%s","skills":[%s]}
                """.formatted(title, deadline, skills);
    }

    private String exampleSkills() {
        return """
                {"skillId":"%s","required":true,"minLevel":2},
                {"skillId":"%s","required":true,"minLevel":2},
                {"skillId":"%s","required":false,"minLevel":1}
                """.formatted(javaSkill, sqlSkill, gitSkill);
    }

    private static Instant inDays(int days) {
        return Instant.now().plus(days, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS);
    }

    private String createJob(Recruiter r, String title, String skills) throws Exception {
        String body = r.client().post("/api/v1/organizations/" + r.orgId() + "/jobs", jobJson(title, inDays(30), skills))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private String publishedJob(Recruiter r, String title, String skills) throws Exception {
        String id = createJob(r, title, skills);
        r.client().post("/api/v1/organizations/" + r.orgId() + "/jobs/" + id + "/publish", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.publishedAt").isNotEmpty());
        return id;
    }

    private String apply(Student s, String jobId) throws Exception {
        String body = s.client().post("/api/v1/jobs/" + jobId + "/applications", """
                        {"cvId":"%s"}
                        """.formatted(s.cvId()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("APPLIED"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private ApplicationStatus inTx(java.util.function.Supplier<ApplicationStatus> action) {
        return tx.execute(status -> action.get());
    }

    // ---- Tests ------------------------------------------------------------------------------------------------

    @Test
    void onlyApprovedOrganizationsCanCreateJobsAndDraftsStayHidden() throws Exception {
        Recruiter pending = recruiter("hr@pending.example", "Pending Ltd", false);
        pending.client().post("/api/v1/organizations/" + pending.orgId() + "/jobs", jobJson("Dev", inDays(10), ""))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ORGANIZATION_NOT_APPROVED"));

        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String draft = createJob(acme, "Junior Backend Engineer", exampleSkills());
        Student s = student("s1@example.com");

        s.client().get("/api/v1/jobs/" + draft).andExpect(status().isNotFound());
        s.client().get("/api/v1/jobs").andExpect(jsonPath("$.total").value(0));
        s.client().post("/api/v1/jobs/" + draft + "/applications", """
                {"cvId":"%s"}
                """.formatted(s.cvId())).andExpect(status().isNotFound());

        acme.client().post("/api/v1/organizations/" + acme.orgId() + "/jobs/" + draft + "/publish", null)
                .andExpect(status().isOk());
        s.client().get("/api/v1/jobs").andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].organizationName").value("Acme Labs"))
                .andExpect(jsonPath("$.items[0].skills", hasSize(3)));

        // Suspending the organization hides its jobs again.
        admin.patch("/api/v1/admin/organizations/" + acme.orgId() + "/status", """
                {"status":"SUSPENDED"}
                """).andExpect(status().isOk());
        s.client().get("/api/v1/jobs/" + draft).andExpect(status().isNotFound());
        acme.client().get("/api/v1/organizations/" + acme.orgId() + "/jobs").andExpect(status().isForbidden());
    }

    @Test
    void jobValidationRejectsPastDeadlinesBadSalariesAndUnknownSkills() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String path = "/api/v1/organizations/" + acme.orgId() + "/jobs";
        acme.client().post(path, jobJson("Dev", inDays(-1), "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("DEADLINE_IN_PAST"));
        acme.client().post(path, jobJson("Dev", inDays(5), """
                {"skillId":"%s","required":true,"minLevel":2}""".formatted(UUID.randomUUID())))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("UNKNOWN_SKILL"));
        acme.client().post(path, jobJson("Dev", inDays(5), """
                {"skillId":"%s","required":true,"minLevel":2},{"skillId":"%s","required":false,"minLevel":1}"""
                .formatted(javaSkill, javaSkill)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("DUPLICATE_SKILL"));
        acme.client().post(path, jobJson("Dev", inDays(5), """
                {"skillId":"%s","required":true,"minLevel":4}""".formatted(javaSkill)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        acme.client().post(path, jobJson("", inDays(5), "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("title"));
        acme.client().post(path, jobJson("Dev", inDays(5), "").replace("\"salaryMax\":45000", "\"salaryMax\":100"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_SALARY_RANGE"));
        acme.client().postWithoutCsrf(path, jobJson("Dev", inDays(5), "")).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));
    }

    @Test
    void matchUsesVerifiedLevelsWithTheDesignedWeights() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String jobId = publishedJob(acme, "Junior Backend Engineer", exampleSkills());
        String noSkills = publishedJob(acme, "General Intern", "");
        Student s = student("s1@example.com");
        verify(s, javaSkill, 2);
        verify(s, sqlSkill, 1);
        // A declared level never counts.
        jdbc.update("UPDATE student_skills SET declared_level = 3 WHERE student_id = ? AND skill_id = ?", s.id(),
                sqlSkill);

        s.client().get("/api/v1/jobs/" + jobId + "/match").andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.score").value(60))
                .andExpect(jsonPath("$.matched", contains("Java")))
                .andExpect(jsonPath("$.gaps[0].skill").value("SQL"))
                .andExpect(jsonPath("$.gaps[0].verified").value(1))
                .andExpect(jsonPath("$.gaps[0].requiredLevel").value(2))
                .andExpect(jsonPath("$.recommendations[0].trackSlug").value("sql"))
                .andExpect(jsonPath("$.skills[0].evidenceAt").isNotEmpty());
        s.client().get("/api/v1/jobs/" + noSkills + "/match")
                .andExpect(jsonPath("$.available").value(false))
                .andExpect(jsonPath("$.score").doesNotExist());

        s.client().get("/api/v1/jobs?minMatch=50").andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].match.score").value(60));
        s.client().get("/api/v1/jobs?sort=MATCH").andExpect(jsonPath("$.items[0].id").value(jobId))
                .andExpect(jsonPath("$.items[1].match.available").value(false));

        acme.client().get("/api/v1/jobs/" + jobId + "/match").andExpect(status().isForbidden());
        acme.client().get("/api/v1/jobs?minMatch=10").andExpect(status().isBadRequest());
        acme.client().get("/api/v1/jobs/" + jobId).andExpect(status().isOk())
                .andExpect(jsonPath("$.match").doesNotExist());
    }

    @Test
    void searchesAllEligibleJobsBeforeSortingAndPaging() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme", true);
        Student student = student("student@example.com");
        verify(student, javaSkill, 2);
        String older = publishedJob(acme, "Older Java role", """
                {"skillId":"%s","required":true,"minLevel":3}
                """.formatted(javaSkill));
        String unverified = publishedJob(acme, "Unverified SQL role", """
                {"skillId":"%s","required":true,"minLevel":1}
                """.formatted(sqlSkill));
        UUID olderId = UUID.fromString(older);
        jdbc.update("UPDATE jobs SET published_at = now() - interval '2 days', deadline = now() + interval '1 day' "
                + "WHERE id = ?", olderId);
        jdbc.update("""
                INSERT INTO jobs (id, org_id, title, description, employment_type, experience_level, work_mode,
                                  location, deadline, status, published_at, created_by, created_at, updated_at)
                SELECT gen_random_uuid(), org_id, 'Newer role ' || n, description, employment_type, experience_level,
                       work_mode, location, now() + interval '7 days', 'PUBLISHED', now() - interval '1 day',
                       created_by, now(), now()
                FROM jobs CROSS JOIN generate_series(1, 501) n
                WHERE id = ?
                """, olderId);

        student.client().get("/api/v1/jobs?sort=MATCH&size=2").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(503))
                .andExpect(jsonPath("$.items[*].id", contains(older, unverified)))
                .andExpect(jsonPath("$.items[0].match.score").value(67))
                .andExpect(jsonPath("$.items[1].match.score").value(0));
        student.client().get("/api/v1/jobs/" + older + "/match").andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(67));
        student.client().get("/api/v1/jobs?minMatch=67").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[*].id", contains(older)));
        student.client().get("/api/v1/jobs?minMatch=68").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.items", hasSize(0)));
        student.client().get("/api/v1/jobs?sort=DEADLINE&size=1").andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].id", contains(older)));
        acme.client().get("/api/v1/jobs?page=502&size=1").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(503))
                .andExpect(jsonPath("$.items[*].id", contains(older)));
        student.client().get("/api/v1/jobs?page=2147483647&size=100").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(503))
                .andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void searchFiltersByTextSkillTypeModeAndLocation() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        publishedJob(acme, "Junior Backend Engineer", exampleSkills());
        String intern = createJob(acme, "Data Intern 100%", """
                {"skillId":"%s","required":true,"minLevel":1}""".formatted(sqlSkill));
        acme.client().patch("/api/v1/organizations/" + acme.orgId() + "/jobs/" + intern,
                        jobJson("Data Intern 100%", inDays(20), """
                                {"skillId":"%s","required":true,"minLevel":1}""".formatted(sqlSkill))
                                .replace("FULL_TIME", "INTERNSHIP").replace("HYBRID", "REMOTE")
                                .replace("Dhaka", "Chattogram"))
                .andExpect(status().isOk());
        acme.client().post("/api/v1/organizations/" + acme.orgId() + "/jobs/" + intern + "/publish", null)
                .andExpect(status().isOk());
        Student s = student("s1@example.com");

        s.client().get("/api/v1/jobs?q=backend").andExpect(jsonPath("$.total").value(1));
        s.client().get("/api/v1/jobs?q=acme").andExpect(jsonPath("$.total").value(2));
        s.client().get("/api/v1/jobs?q=intern 100").andExpect(jsonPath("$.total").value(1));
        s.client().get("/api/v1/jobs?skill=git").andExpect(jsonPath("$.total").value(1));
        s.client().get("/api/v1/jobs?skill=sql&skill=java").andExpect(jsonPath("$.total").value(1));
        s.client().get("/api/v1/jobs?skill=sql").andExpect(jsonPath("$.total").value(2));
        s.client().get("/api/v1/jobs?type=INTERNSHIP").andExpect(jsonPath("$.total").value(1));
        s.client().get("/api/v1/jobs?mode=REMOTE&location=chatto").andExpect(jsonPath("$.total").value(1));
        s.client().get("/api/v1/jobs?organizationId=" + acme.orgId() + "&size=1")
                .andExpect(jsonPath("$.total").value(2)).andExpect(jsonPath("$.items", hasSize(1)));
        s.client().get("/api/v1/jobs?type=BOGUS").andExpect(status().isBadRequest());
    }

    @Test
    void studentAppliesOnceWithAnyScoreAndOwnCvOnly() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String jobId = publishedJob(acme, "Junior Backend Engineer", exampleSkills());
        Student s = student("s1@example.com");
        Student other = student("s2@example.com");

        // Someone else's CV is not found.
        s.client().post("/api/v1/jobs/" + jobId + "/applications", """
                {"cvId":"%s"}
                """.formatted(other.cvId())).andExpect(status().isNotFound());

        // Match is 0%, the student can still apply.
        String applicationId = apply(s, jobId);
        s.client().post("/api/v1/jobs/" + jobId + "/applications", """
                        {"cvId":"%s"}
                        """.formatted(s.cvId())).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_APPLIED"));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM applications WHERE job_id = ?::uuid", Integer.class,
                jobId)).isEqualTo(1);

        s.client().get("/api/v1/jobs/" + jobId).andExpect(jsonPath("$.applicationId").value(applicationId))
                .andExpect(jsonPath("$.applicationStatus").value("APPLIED"));
        s.client().get("/api/v1/students/me/applications").andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].jobTitle").value("Junior Backend Engineer"))
                .andExpect(jsonPath("$[0].organizationName").value("Acme Labs"))
                .andExpect(jsonPath("$[0].events[0].toStatus").value("APPLIED"))
                .andExpect(jsonPath("$[0].events[0].actor").value("APPLICANT"));

        // A submitted CV cannot be deleted out from under the application.
        s.client().delete("/api/v1/students/me/cvs/" + s.cvId()).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CV_IN_USE"));
        s.client().get("/api/v1/students/me/cvs").andExpect(jsonPath("$", hasSize(1)));
        acme.client().post("/api/v1/jobs/" + jobId + "/applications", """
                {"cvId":"%s"}
                """.formatted(s.cvId())).andExpect(status().isForbidden());
    }

    @Test
    void closedAndExpiredJobsRejectApplications() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String closed = publishedJob(acme, "Closed Role", "");
        String expired = publishedJob(acme, "Expired Role", "");
        acme.client().post("/api/v1/organizations/" + acme.orgId() + "/jobs/" + closed + "/close", null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CLOSED"));
        jdbc.update("UPDATE jobs SET deadline = now() - interval '1 minute' WHERE id = ?::uuid", expired);
        Student s = student("s1@example.com");

        for (String job : new String[]{closed, expired}) {
            s.client().post("/api/v1/jobs/" + job + "/applications", """
                            {"cvId":"%s"}
                            """.formatted(s.cvId())).andExpect(status().isConflict())
                    .andExpect(jsonPath("$.code").value("JOB_NOT_OPEN"));
            s.client().get("/api/v1/jobs/" + job).andExpect(status().isNotFound());
        }
        s.client().get("/api/v1/jobs").andExpect(jsonPath("$.total").value(0));

        String draft = createJob(acme, "Late Draft", "");
        jdbc.update("UPDATE jobs SET deadline = now() - interval '1 minute' WHERE id = ?::uuid", draft);
        acme.client().post("/api/v1/organizations/" + acme.orgId() + "/jobs/" + draft + "/publish", null)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("DEADLINE_PASSED"));
        acme.client().post("/api/v1/organizations/" + acme.orgId() + "/jobs/" + closed + "/publish", null)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_TRANSITION"));
        acme.client().patch("/api/v1/organizations/" + acme.orgId() + "/jobs/" + closed,
                        jobJson("Reopen", inDays(9), ""))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("JOB_CLOSED"));
    }

    @Test
    void applicationKeepsTheRequirementSnapshotAfterJobEdits() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String jobId = publishedJob(acme, "Junior Backend Engineer", exampleSkills());
        Student s = student("s1@example.com");
        verify(s, sqlSkill, 2);
        String applicationId = apply(s, jobId);

        acme.client().patch("/api/v1/organizations/" + acme.orgId() + "/jobs/" + jobId,
                        jobJson("Senior Platform Engineer", inDays(40), """
                                {"skillId":"%s","required":true,"minLevel":3}""".formatted(gitSkill)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Senior Platform Engineer"))
                .andExpect(jsonPath("$.applicationCount").value(1));

        s.client().get("/api/v1/students/me/applications")
                .andExpect(jsonPath("$[0].jobTitle").value("Junior Backend Engineer"));
        acme.client().get("/api/v1/organizations/" + acme.orgId() + "/applications/" + applicationId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobTitle").value("Junior Backend Engineer"))
                .andExpect(jsonPath("$.requirements.skills", hasSize(3)))
                .andExpect(jsonPath("$.requirements.skills[0].name").value("Java"))
                // Snapshot requirements with live verified evidence: (2·0 + 2·1 + 1·0) / 5 = 40.
                .andExpect(jsonPath("$.match.score").value(40))
                .andExpect(jsonPath("$.applicant.fullName").value("Student s1@example.com"))
                .andExpect(jsonPath("$.applicant.cgpa").doesNotExist());
        assertThat(jdbc.queryForObject("SELECT cv_file_id::text FROM applications WHERE id = ?::uuid", String.class,
                applicationId)).isEqualTo(s.cvId());
    }

    @Test
    void recruiterDecisionsFollowAllowedTransitionsAndShowInTheStudentTimeline() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String jobId = publishedJob(acme, "Junior Backend Engineer", exampleSkills());
        Student s = student("s1@example.com");
        String applicationId = apply(s, jobId);
        String statusPath = "/api/v1/organizations/" + acme.orgId() + "/applications/" + applicationId + "/status";

        acme.client().get("/api/v1/organizations/" + acme.orgId() + "/jobs/" + jobId + "/applications")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].matchScore").value(0))
                .andExpect(jsonPath("$.items[0].studentName").value("Student s1@example.com"));

        acme.client().patch(statusPath, """
                {"status":"INVITED"}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_STATUS"));
        acme.client().patch(statusPath, """
                {"status":"OFFERED"}
                """).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_TRANSITION"));
        acme.client().patch(statusPath, """
                        {"status":"SHORTLISTED"}
                        """).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHORTLISTED"))
                .andExpect(jsonPath("$.allowedStatuses", contains("OFFERED", "REJECTED")));
        // Repeating the same decision is harmless and adds no event.
        acme.client().patch(statusPath, """
                {"status":"SHORTLISTED"}
                """).andExpect(status().isOk());
        acme.client().patch(statusPath, """
                {"status":"OFFERED"}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.allowedStatuses", hasSize(0)));
        acme.client().patch(statusPath, """
                {"status":"REJECTED"}
                """).andExpect(status().isConflict());

        s.client().get("/api/v1/students/me/applications")
                .andExpect(jsonPath("$[0].status").value("OFFERED"))
                .andExpect(jsonPath("$[0].withdrawable").value(false))
                .andExpect(jsonPath("$[0].events", hasSize(3)))
                .andExpect(jsonPath("$[0].events[1].toStatus").value("SHORTLISTED"))
                .andExpect(jsonPath("$[0].events[1].actor").value("ORGANIZATION"));
        s.client().post("/api/v1/applications/" + applicationId + "/withdraw", null)
                .andExpect(status().isConflict());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM audit_events WHERE action = 'APPLICATION_STATUS_CHANGED'",
                Integer.class)).isEqualTo(2);
    }

    @Test
    void studentWithdrawsOnlyOwnApplication() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String jobId = publishedJob(acme, "Junior Backend Engineer", "");
        Student s = student("s1@example.com");
        Student other = student("s2@example.com");
        String applicationId = apply(s, jobId);

        other.client().post("/api/v1/applications/" + applicationId + "/withdraw", null)
                .andExpect(status().isNotFound());
        s.client().post("/api/v1/applications/" + applicationId + "/withdraw", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("WITHDRAWN"));
        s.client().post("/api/v1/applications/" + applicationId + "/withdraw", null).andExpect(status().isOk());
        // Withdrawn still counts as applied; no second application.
        s.client().post("/api/v1/jobs/" + jobId + "/applications", """
                {"cvId":"%s"}
                """.formatted(s.cvId())).andExpect(status().isConflict());
    }

    @Test
    void otherOrganizationsCannotSeeJobsApplicantsOrCvs() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        Recruiter rival = recruiter("hr@rival.example", "Rival Corp", true);
        String jobId = publishedJob(acme, "Junior Backend Engineer", exampleSkills());
        Student s = student("s1@example.com");
        String applicationId = apply(s, jobId);

        String acmeBase = "/api/v1/organizations/" + acme.orgId();
        String rivalBase = "/api/v1/organizations/" + rival.orgId();
        // Through the other organization's path.
        rival.client().get(acmeBase + "/jobs/" + jobId).andExpect(status().isNotFound());
        rival.client().get(acmeBase + "/jobs/" + jobId + "/applications").andExpect(status().isNotFound());
        rival.client().get(acmeBase + "/applications/" + applicationId).andExpect(status().isNotFound());
        rival.client().get(acmeBase + "/applications/" + applicationId + "/cv").andExpect(status().isNotFound());
        rival.client().patch(acmeBase + "/applications/" + applicationId + "/status", """
                {"status":"REJECTED"}
                """).andExpect(status().isNotFound());
        rival.client().patch(acmeBase + "/jobs/" + jobId, jobJson("Hijack", inDays(3), ""))
                .andExpect(status().isNotFound());
        // Through their own organization's path with Acme's IDs.
        rival.client().get(rivalBase + "/jobs/" + jobId).andExpect(status().isNotFound());
        rival.client().get(rivalBase + "/applications/" + applicationId).andExpect(status().isNotFound());
        rival.client().get(rivalBase + "/applications/" + applicationId + "/cv").andExpect(status().isNotFound());
        rival.client().post(rivalBase + "/jobs/" + jobId + "/close", null).andExpect(status().isNotFound());

        s.client().get(acmeBase + "/applications/" + applicationId).andExpect(status().isForbidden());
        assertThat(jdbc.queryForObject("SELECT status FROM applications WHERE id = ?::uuid", String.class,
                applicationId)).isEqualTo("APPLIED");

        acme.client().get(acmeBase + "/applications/" + applicationId + "/cv").andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(content().bytes(PDF));
    }

    @Test
    void assessmentModuleHooksRecordInvitationAndResultIdempotently() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String jobId = publishedJob(acme, "Junior Backend Engineer", "");
        Student s = student("s1@example.com");
        UUID applicationId = UUID.fromString(apply(s, jobId));
        UUID recruiterId = UUID.fromString(JsonPath.read(acme.client().get("/api/v1/auth/me").andReturn()
                .getResponse().getContentAsString(), "$.id"));

        assertThat(inTx(() -> applicationService.recordAssessed(applicationId, recruiterId)))
                .isEqualTo(ApplicationStatus.APPLIED);
        assertThat(inTx(() -> applicationService.recordInvitation(applicationId, recruiterId)))
                .isEqualTo(ApplicationStatus.INVITED);
        assertThat(inTx(() -> applicationService.recordInvitation(applicationId, recruiterId)))
                .isEqualTo(ApplicationStatus.INVITED);
        assertThat(inTx(() -> applicationService.recordAssessed(applicationId, recruiterId)))
                .isEqualTo(ApplicationStatus.ASSESSED);
        assertThat(inTx(() -> applicationService.recordAssessed(applicationId, recruiterId)))
                .isEqualTo(ApplicationStatus.ASSESSED);

        s.client().get("/api/v1/students/me/applications")
                .andExpect(jsonPath("$[0].events[*].toStatus", contains("APPLIED", "INVITED", "ASSESSED")));
        org.assertj.core.api.Assertions.assertThatThrownBy(
                        () -> applicationService.recordInvitation(applicationId, recruiterId))
                .hasMessageContaining("transaction");
    }
}
