package com.campusbridge.assessment;

import com.campusbridge.identity.AuthService;
import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import com.campusbridge.learning.SkillCatalog;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Company tests end to end: authoring, publishing, invitations, the one attempt, results and isolation. */
class CompanyTestIntegrationTest extends IntegrationTest {

    private static final String ADMIN_PASSWORD = "admin-password-123";
    private static final byte[] PDF = "%PDF-1.4\n% synthetic test CV\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);
    private static final String QUESTIONS = """
            {"questions":[
              {"promptMarkdown":"Which index type suits equality lookups?","options":["Hash","None"],
               "correctOption":0,"points":2},
              {"promptMarkdown":"What does ACID's I stand for?","options":["Integrity","Isolation","Indexing"],
               "correctOption":1,"points":3}
            ]}
            """;

    @Autowired
    private AuthService authService;

    @Autowired
    private SkillCatalog catalog;

    private ApiClient admin;

    @BeforeEach
    void setUp() throws Exception {
        catalog.ensureSeeded();
        authService.createAdmin("admin@example.com", ADMIN_PASSWORD, "Admin");
        admin = client();
        admin.login("admin@example.com", ADMIN_PASSWORD).andExpect(status().isOk());
    }

    // ---- Helpers ----------------------------------------------------------------------------------------------

    private record Recruiter(ApiClient client, String orgId) {

        String tests() {
            return "/api/v1/organizations/" + orgId + "/assessments";
        }
    }

    private Recruiter recruiter(String email, String org, boolean approve) throws Exception {
        ApiClient c = client();
        String body = c.registerRecruiter(email, org).andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString();
        String orgId = JsonPath.read(body, "$.organizations[0].organizationId");
        if (approve) {
            admin.patch("/api/v1/admin/organizations/" + orgId + "/status", "{\"status\":\"APPROVED\"}")
                    .andExpect(status().isOk());
        }
        return new Recruiter(c, orgId);
    }

    private record Student(ApiClient client, String cvId) {
    }

    private Student student(String email) throws Exception {
        ApiClient c = client();
        c.registerStudent(email, "Student " + email).andExpect(status().isCreated());
        String cv = c.upload("/api/v1/students/me/cvs", "cv.pdf", "application/pdf", PDF)
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new Student(c, JsonPath.read(cv, "$.id"));
    }

    private String publishedJob(Recruiter r) throws Exception {
        String body = r.client().post("/api/v1/organizations/" + r.orgId() + "/jobs", """
                        {"title":"Backend Intern","description":"Build REST services.","employmentType":"INTERNSHIP",
                         "experienceLevel":"ENTRY","workMode":"ONSITE","location":"Dhaka","deadline":"%s","skills":[]}
                        """.formatted(Instant.now().plus(20, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String jobId = JsonPath.read(body, "$.id");
        r.client().post("/api/v1/organizations/" + r.orgId() + "/jobs/" + jobId + "/publish", null)
                .andExpect(status().isOk());
        return jobId;
    }

    private String apply(Student s, String jobId) throws Exception {
        String body = s.client().post("/api/v1/jobs/" + jobId + "/applications", "{\"cvId\":\"" + s.cvId() + "\"}")
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private String draft(Recruiter r) throws Exception {
        String body = r.client().post(r.tests(), """
                        {"title":"Acme SQL screen","descriptionMarkdown":"Two quick questions.","skill":"sql",
                         "durationMinutes":20,"passPercent":60}
                        """).andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.skill.slug").value("sql"))
                .andExpect(jsonPath("$.durationSeconds").value(1200))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private String published(Recruiter r) throws Exception {
        String id = draft(r);
        r.client().put(r.tests() + "/" + id + "/questions", QUESTIONS).andExpect(status().isOk());
        r.client().post(r.tests() + "/" + id + "/publish", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
        return id;
    }

    private static String invite(String applicationId, Instant expiresAt) {
        return "{\"applicationIds\":[\"" + applicationId + "\"],\"expiresAt\":\"" + expiresAt + "\"}";
    }

    private static Instant inDays(int days) {
        return Instant.now().plus(days, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS);
    }

    private String applicationStatus(String applicationId) {
        return jdbc.queryForObject("SELECT status FROM applications WHERE id = ?::uuid", String.class, applicationId);
    }

    // ---- Tests ------------------------------------------------------------------------------------------------

    @Test
    void recruiterAuthorsPublishesInvitesAndSeesTheGradedResult() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String testId = draft(acme);

        acme.client().post(acme.tests() + "/" + testId + "/publish", null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TEST_HAS_NO_QUESTIONS"));
        acme.client().put(acme.tests() + "/" + testId + "/questions", """
                {"questions":[{"promptMarkdown":"Q","options":["A","B"],"correctOption":3,"points":1}]}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_CORRECT_OPTION"));
        acme.client().put(acme.tests() + "/" + testId + "/questions", QUESTIONS).andExpect(status().isOk())
                .andExpect(jsonPath("$.questionCount").value(2))
                .andExpect(jsonPath("$.totalPoints").value(5))
                .andExpect(jsonPath("$.questions[1].options[1].key").value("b"))
                .andExpect(jsonPath("$.questions[1].correctOptionKey").value("b"));
        // Replacing the list leaves no orphan questions behind.
        acme.client().put(acme.tests() + "/" + testId + "/questions", QUESTIONS).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM questions WHERE owner_org_id = ?::uuid", Integer.class,
                acme.orgId())).isEqualTo(2);

        acme.client().post(acme.tests() + "/" + testId + "/invitations", invite(UUID.randomUUID().toString(),
                inDays(3))).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("TEST_NOT_PUBLISHED"));
        acme.client().post(acme.tests() + "/" + testId + "/publish", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.publishedAt").isNotEmpty());
        acme.client().put(acme.tests() + "/" + testId + "/questions", QUESTIONS).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TEST_PUBLISHED"));
        acme.client().put(acme.tests() + "/" + testId, """
                {"title":"Changed","skill":"sql","durationMinutes":5,"passPercent":10}
                """).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("TEST_PUBLISHED"));

        Student ana = student("ana@example.com");
        String applicationId = apply(ana, publishedJob(acme));

        acme.client().post(acme.tests() + "/" + testId + "/invitations", invite(applicationId, inDays(-1)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_EXPIRY"));
        acme.client().post(acme.tests() + "/" + testId + "/invitations", invite(applicationId, inDays(3)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("INVITED"))
                .andExpect(jsonPath("$[0].studentName").value("Student ana@example.com"));
        // Inviting again returns the same invitation.
        acme.client().post(acme.tests() + "/" + testId + "/invitations", invite(applicationId, inDays(3)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM assessment_invitations", Integer.class)).isEqualTo(1);
        assertThat(applicationStatus(applicationId)).isEqualTo("INVITED");

        // The student sees the invitation, but the company test is not in the platform list.
        String invitations = ana.client().get("/api/v1/students/me/invitations").andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].applicationId").value(applicationId))
                .andExpect(jsonPath("$[0].organizationName").value("Acme Labs"))
                .andExpect(jsonPath("$[0].jobTitle").value("Backend Intern"))
                .andExpect(jsonPath("$[0].status").value("INVITED"))
                .andReturn().getResponse().getContentAsString();
        assertThat(invitations).doesNotContain("correct");
        ana.client().get("/api/v1/assessments").andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == '" + testId + "')]").isEmpty());
        ana.client().get("/api/v1/assessments/" + testId).andExpect(status().isOk())
                .andExpect(jsonPath("$.type").value("COMPANY"))
                .andExpect(jsonPath("$.standing.state").value("NOT_STARTED"));

        String started = ana.client().post("/api/v1/assessments/" + testId + "/attempts", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assessment.type").value("COMPANY"))
                .andExpect(jsonPath("$.questions.length()").value(2))
                .andReturn().getResponse().getContentAsString();
        assertThat(started).doesNotContain("correct").doesNotContain("answerKey");
        String attemptId = JsonPath.read(started, "$.id");
        List<String> questionIds = JsonPath.read(started, "$.questions[*].id");
        ana.client().put("/api/v1/attempts/" + attemptId + "/answers/" + questionIds.get(0), "{\"optionKey\":\"a\"}")
                .andExpect(status().isOk());
        ana.client().put("/api/v1/attempts/" + attemptId + "/answers/" + questionIds.get(1), "{\"optionKey\":\"a\"}")
                .andExpect(status().isOk());

        acme.client().get(acme.tests() + "/" + testId + "/results").andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("STARTED"))
                .andExpect(jsonPath("$[0].attemptStatus").value("IN_PROGRESS"));

        ana.client().post("/api/v1/attempts/" + attemptId + "/submit", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.outcome").value("FAILED"))
                .andExpect(jsonPath("$.percent").value(40.0))
                .andExpect(jsonPath("$.evidence").isEmpty())
                .andExpect(jsonPath("$.retakeAvailableAt").isEmpty());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM skill_evidence", Integer.class)).isZero();
        assertThat(applicationStatus(applicationId)).isEqualTo("ASSESSED");

        // One attempt per invitation.
        ana.client().post("/api/v1/assessments/" + testId + "/attempts", null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_SUBMITTED"));
        ana.client().get("/api/v1/students/me/invitations").andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("GRADED"))
                .andExpect(jsonPath("$[0].outcome").value("FAILED"))
                .andExpect(jsonPath("$[0].percent").value(40.0));

        acme.client().get(acme.tests() + "/" + testId + "/results").andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("GRADED"))
                .andExpect(jsonPath("$[0].outcome").value("FAILED"))
                .andExpect(jsonPath("$[0].earned").value(2.0))
                .andExpect(jsonPath("$[0].possible").value(5));
        acme.client().get("/api/v1/organizations/" + acme.orgId() + "/applications/" + applicationId + "/invitations")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].assessmentTitle").value("Acme SQL screen"));
        acme.client().get(acme.tests()).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].invitedCount").value(1))
                .andExpect(jsonPath("$[0].gradedCount").value(1));
    }

    @Test
    void anotherOrganizationAndUninvitedStudentsCannotSeeOrUseTheTest() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        Recruiter rival = recruiter("hr@rival.example", "Rival Inc", true);
        Recruiter pending = recruiter("hr@pending.example", "Pending Ltd", false);
        String testId = published(acme);
        String rivalTest = published(rival);
        Student ana = student("ana@example.com");
        String applicationId = apply(ana, publishedJob(acme));

        String foreign = rival.tests() + "/" + testId;
        rival.client().get(foreign).andExpect(status().isNotFound());
        rival.client().get(foreign + "/results").andExpect(status().isNotFound());
        rival.client().put(foreign + "/questions", QUESTIONS).andExpect(status().isNotFound());
        rival.client().post(foreign + "/publish", null).andExpect(status().isNotFound());
        rival.client().post(foreign + "/invitations", invite(applicationId, inDays(2)))
                .andExpect(status().isNotFound());
        // Rival cannot invite Acme's applicant to its own test either.
        rival.client().post(rival.tests() + "/" + rivalTest + "/invitations", invite(applicationId, inDays(2)))
                .andExpect(status().isNotFound());
        rival.client().get("/api/v1/organizations/" + rival.orgId() + "/applications/" + applicationId
                + "/invitations").andExpect(status().isNotFound());
        // Acme's URL with Rival's session: not a member.
        rival.client().get(acme.tests() + "/" + testId).andExpect(status().isNotFound());
        rival.client().get(rival.tests()).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        pending.client().get(pending.tests()).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ORGANIZATION_NOT_APPROVED"));
        // Organization routes are for recruiters only.
        ana.client().get(acme.tests()).andExpect(status().isForbidden());

        // Without an invitation the company test does not exist for the student.
        ana.client().get("/api/v1/assessments/" + testId).andExpect(status().isNotFound());
        ana.client().post("/api/v1/assessments/" + testId + "/attempts", null).andExpect(status().isNotFound());
        assertThat(applicationStatus(applicationId)).isEqualTo("APPLIED");

        acme.client().postWithoutCsrf(acme.tests() + "/" + testId + "/invitations",
                invite(applicationId, inDays(2))).andExpect(status().isForbidden());
        acme.client().post(acme.tests() + "/" + testId + "/invitations", invite(applicationId, inDays(2)))
                .andExpect(status().isOk());
        Student other = student("other@example.com");
        other.client().get("/api/v1/assessments/" + testId).andExpect(status().isNotFound());
        other.client().get("/api/v1/students/me/invitations").andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void anUnstartedInvitationExpiresAndCannotBeStarted() throws Exception {
        Recruiter acme = recruiter("hr@acme.example", "Acme Labs", true);
        String testId = published(acme);
        Student ana = student("ana@example.com");
        String applicationId = apply(ana, publishedJob(acme));
        acme.client().post(acme.tests() + "/" + testId + "/invitations", invite(applicationId, inDays(2)))
                .andExpect(status().isOk());
        jdbc.update("UPDATE assessment_invitations SET expires_at = now() - interval '1 minute'");

        acme.client().get(acme.tests() + "/" + testId + "/results").andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("EXPIRED"));
        ana.client().post("/api/v1/assessments/" + testId + "/attempts", null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVITATION_EXPIRED"));
        assertThat(jdbc.queryForObject("SELECT status FROM assessment_invitations", String.class))
                .isEqualTo("EXPIRED");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM attempts", Integer.class)).isZero();
    }
}
