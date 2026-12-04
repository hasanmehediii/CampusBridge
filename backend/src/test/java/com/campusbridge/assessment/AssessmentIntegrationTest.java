package com.campusbridge.assessment;

import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import com.campusbridge.learning.LearningContentImporter;
import com.campusbridge.learning.SkillCatalog;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Platform tests end to end against real PostgreSQL with the demo content imported. */
class AssessmentIntegrationTest extends IntegrationTest {

    private static final String TESTS = "/api/v1/assessments";
    private static final String ATTEMPTS = "/api/v1/attempts";
    /** Level 1 for every track, plus levels 2 and 3 for programming, DSA and SQL. */
    private static final int PLATFORM_TESTS = 13;

    @Autowired
    SkillCatalog catalog;

    @Autowired
    LearningContentImporter importer;

    @Autowired
    AttemptExpirySweeper sweeper;

    @BeforeEach
    void content() {
        catalog.ensureSeeded();
        assertThat(importer.importAll().failedFiles()).isZero();
    }

    @Test
    void importsPublishedPlatformTestsOnceAndListsThemWithoutKeys() throws Exception {
        assertThat(importer.importAll().failedFiles()).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM assessments WHERE type = 'PLATFORM' AND status = 'PUBLISHED'",
                Integer.class)).isEqualTo(PLATFORM_TESTS);
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM assessment_questions aq JOIN questions q ON q.id = aq.question_id
                WHERE q.purpose <> 'ASSESSMENT'
                """, Integer.class)).isZero();

        ApiClient student = student("tests-list@example.com");
        String list = student.get(TESTS).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(PLATFORM_TESTS))
                .andExpect(jsonPath("$[0].skill.slug").value("programming-fundamentals"))
                .andExpect(jsonPath("$[0].level").value(1))
                .andExpect(jsonPath("$[0].standing.state").value("NOT_STARTED"))
                .andReturn().getResponse().getContentAsString();
        assertThat(list).doesNotContain("answer").doesNotContain("explanation");

        String sqlTest = testId("sql-level-1");
        student.get(TESTS + "/" + sqlTest).andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("SQL and Databases, Level 1"))
                .andExpect(jsonPath("$.durationSeconds").value(900))
                .andExpect(jsonPath("$.passPercent").value(70))
                .andExpect(jsonPath("$.questionCount").value(6));
        student.get(TESTS + "/" + UUID.randomUUID()).andExpect(status().isNotFound());
    }

    @Test
    void passingWritesEvidenceRaisesTheVerifiedLevelAndCannotBeRepeated() throws Exception {
        ApiClient student = student("tests-pass@example.com");
        String testId = testId("sql-level-1");

        String started = student.post(TESTS + "/" + testId + "/attempts", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.questions.length()").value(6))
                .andExpect(jsonPath("$.questions[0].options.length()").value(4))
                .andExpect(jsonPath("$.serverNow").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        assertThat(started).doesNotContain("answer").doesNotContain("explanation").doesNotContain("correct");
        String attemptId = JsonPath.read(started, "$.id");

        // Starting again returns the same open attempt.
        student.post(TESTS + "/" + testId + "/attempts", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(attemptId));

        Map<String, String> keys = keys(testId);
        List<String> questionIds = JsonPath.read(started, "$.questions[*].id");
        // Five of six right: 83.33% passes the 70% mark.
        for (int i = 0; i < questionIds.size(); i++) {
            String q = questionIds.get(i);
            String option = i == 0 ? wrong(keys.get(q)) : keys.get(q);
            student.put(ATTEMPTS + "/" + attemptId + "/answers/" + q, "{\"optionKey\":\"" + option + "\"}")
                    .andExpect(status().isOk()).andExpect(jsonPath("$.optionKey").value(option));
        }
        // A changed answer replaces the saved one.
        student.put(ATTEMPTS + "/" + attemptId + "/answers/" + questionIds.get(1),
                "{\"optionKey\":\"" + keys.get(questionIds.get(1)) + "\"}").andExpect(status().isOk());
        student.get(ATTEMPTS + "/" + attemptId).andExpect(status().isOk())
                .andExpect(jsonPath("$.questions[1].selectedOptionKey").value(keys.get(questionIds.get(1))));
        student.get(ATTEMPTS + "/" + attemptId + "/result").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ATTEMPT_IN_PROGRESS"));

        String result = student.post(ATTEMPTS + "/" + attemptId + "/submit", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("GRADED"))
                .andExpect(jsonPath("$.outcome").value("PASSED"))
                .andExpect(jsonPath("$.earned").value(5.0))
                .andExpect(jsonPath("$.possible").value(6))
                .andExpect(jsonPath("$.percent").value(83.33))
                .andExpect(jsonPath("$.answeredCount").value(6))
                .andExpect(jsonPath("$.endedBy").value("SUBMIT"))
                .andExpect(jsonPath("$.evidence.level").value(1))
                .andExpect(jsonPath("$.evidence.verifiedLevel").value(1))
                .andExpect(jsonPath("$.evidence.skill.slug").value("sql"))
                .andReturn().getResponse().getContentAsString();
        assertThat(result).doesNotContain("correctOption").doesNotContain("explanation");

        // Submitting again is idempotent and writes no second evidence row.
        student.post(ATTEMPTS + "/" + attemptId + "/submit", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.outcome").value("PASSED"))
                .andExpect(jsonPath("$.gradedAt").value(JsonPath.<String>read(result, "$.gradedAt")));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM skill_evidence", Integer.class)).isEqualTo(1);

        student.get("/api/v1/students/me/skills").andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.slug == 'sql')].verifiedLevel").value(1));
        student.get("/api/v1/students/me/evidence").andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].skill.slug").value("sql"))
                .andExpect(jsonPath("$[0].percent").value(83.33))
                .andExpect(jsonPath("$[0].attemptId").value(attemptId));

        student.put(ATTEMPTS + "/" + attemptId + "/answers/" + questionIds.get(0), "{\"optionKey\":\"a\"}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ATTEMPT_CLOSED"));
        student.post(TESTS + "/" + testId + "/attempts", null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_PASSED"));
        student.get(TESTS + "/" + testId).andExpect(status().isOk())
                .andExpect(jsonPath("$.standing.state").value("PASSED"))
                .andExpect(jsonPath("$.standing.bestPercent").value(83.33));
    }

    @Test
    void failingCreatesNoEvidenceAndStartsTheRetakeCooldown() throws Exception {
        ApiClient student = student("tests-fail@example.com");
        String testId = testId("networking-level-1");
        String attemptId = start(student, testId);

        student.post(ATTEMPTS + "/" + attemptId + "/submit", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.outcome").value("FAILED"))
                .andExpect(jsonPath("$.percent").value(0))
                .andExpect(jsonPath("$.answeredCount").value(0))
                .andExpect(jsonPath("$.evidence").doesNotExist())
                .andExpect(jsonPath("$.retakeAvailableAt").isNotEmpty());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM skill_evidence", Integer.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM student_skills WHERE verified_level > 0", Integer.class))
                .isZero();

        student.post(TESTS + "/" + testId + "/attempts", null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("RETAKE_COOLDOWN"));
        student.get(TESTS + "/" + testId).andExpect(status().isOk())
                .andExpect(jsonPath("$.standing.state").value("FAILED"))
                .andExpect(jsonPath("$.standing.retakeAvailableAt").isNotEmpty());

        // After the cooldown a new attempt starts.
        jdbc.update("UPDATE attempts SET started_at = started_at - interval '2 days', "
                + "deadline_at = deadline_at - interval '2 days', ended_at = ended_at - interval '2 days'");
        String retake = start(student, testId);
        assertThat(retake).isNotEqualTo(attemptId);
    }

    @Test
    void anExpiredAttemptRejectsSavesAndGradesOnlyAnswersSavedInTime() throws Exception {
        ApiClient student = student("tests-expired@example.com");
        String testId = testId("operating-systems-level-1");
        String started = student.post(TESTS + "/" + testId + "/attempts", null).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String attemptId = JsonPath.read(started, "$.id");
        List<String> questionIds = JsonPath.read(started, "$.questions[*].id");
        Map<String, String> keys = keys(testId);
        student.put(ATTEMPTS + "/" + attemptId + "/answers/" + questionIds.get(0),
                "{\"optionKey\":\"" + keys.get(questionIds.get(0)) + "\"}").andExpect(status().isOk());

        moveDeadlineToThePast(attemptId);
        student.put(ATTEMPTS + "/" + attemptId + "/answers/" + questionIds.get(1),
                        "{\"optionKey\":\"" + keys.get(questionIds.get(1)) + "\"}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ATTEMPT_EXPIRED"));

        student.get(ATTEMPTS + "/" + attemptId + "/result").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("GRADED"))
                .andExpect(jsonPath("$.endedBy").value("EXPIRY"))
                .andExpect(jsonPath("$.answeredCount").value(1))
                .andExpect(jsonPath("$.earned").value(1.0))
                .andExpect(jsonPath("$.outcome").value("FAILED"));
        student.get(ATTEMPTS + "/" + attemptId).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("GRADED"))
                .andExpect(jsonPath("$.questions.length()").value(0));
    }

    @Test
    void theSweepGradesAbandonedAttempts() throws Exception {
        ApiClient student = student("tests-sweep@example.com");
        String attemptId = start(student, testId("ai-ml-level-1"));
        sweeper.sweep();
        assertThat(attemptStatus(attemptId)).isEqualTo("IN_PROGRESS");

        moveDeadlineToThePast(attemptId);
        sweeper.sweep();
        assertThat(attemptStatus(attemptId)).isEqualTo("GRADED");
        assertThat(jdbc.queryForObject("SELECT ended_by FROM attempts WHERE id = ?::uuid", String.class, attemptId))
                .isEqualTo("EXPIRY");
    }

    @Test
    void rejectsOtherStudentsOtherRolesAnonymousCsrfAndBadAnswers() throws Exception {
        ApiClient owner = student("tests-owner@example.com");
        String testId = testId("dsa-level-1");
        String started = owner.post(TESTS + "/" + testId + "/attempts", null).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String attemptId = JsonPath.read(started, "$.id");
        String question = JsonPath.read(started, "$.questions[0].id");

        ApiClient other = student("tests-other@example.com");
        other.get(ATTEMPTS + "/" + attemptId).andExpect(status().isNotFound());
        other.put(ATTEMPTS + "/" + attemptId + "/answers/" + question, "{\"optionKey\":\"a\"}")
                .andExpect(status().isNotFound());
        other.post(ATTEMPTS + "/" + attemptId + "/submit", null).andExpect(status().isNotFound());
        other.get(ATTEMPTS + "/" + attemptId + "/result").andExpect(status().isNotFound());

        owner.put(ATTEMPTS + "/" + attemptId + "/answers/" + question, "{\"optionKey\":\"z\"}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("UNKNOWN_OPTION"));
        owner.put(ATTEMPTS + "/" + attemptId + "/answers/" + question, "{}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        String practiceQuestion = jdbc.queryForObject("SELECT id FROM questions WHERE slug = 'sql-p-having'",
                UUID.class).toString();
        owner.put(ATTEMPTS + "/" + attemptId + "/answers/" + practiceQuestion, "{\"optionKey\":\"a\"}")
                .andExpect(status().isNotFound());
        owner.postWithoutCsrf(ATTEMPTS + "/" + attemptId + "/submit", null)
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));
        assertThat(attemptStatus(attemptId)).isEqualTo("IN_PROGRESS");

        ApiClient recruiter = client();
        recruiter.registerRecruiter("hr-tests@example.com", "Tests Org").andExpect(status().isCreated());
        recruiter.get(TESTS).andExpect(status().isForbidden());
        recruiter.post(TESTS + "/" + testId + "/attempts", null).andExpect(status().isForbidden());
        recruiter.get(ATTEMPTS + "/" + attemptId).andExpect(status().isForbidden());
        recruiter.get("/api/v1/students/me/evidence").andExpect(status().isForbidden());

        client().get(TESTS).andExpect(status().isUnauthorized());
    }

    @Test
    void aHigherLevelTestRaisesTheVerifiedLevelAndALowerPassNeverLowersIt() throws Exception {
        ApiClient student = student("tests-levels@example.com");
        for (String slug : List.of("sql-level-2", "sql-level-1")) {
            String testId = testId(slug);
            String attemptId = start(student, testId);
            keys(testId).forEach((question, key) -> {
                try {
                    student.put(ATTEMPTS + "/" + attemptId + "/answers/" + question, "{\"optionKey\":\"" + key + "\"}")
                            .andExpect(status().isOk());
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
            });
            student.post(ATTEMPTS + "/" + attemptId + "/submit", null).andExpect(status().isOk())
                    .andExpect(jsonPath("$.outcome").value("PASSED"))
                    .andExpect(jsonPath("$.percent").value(100.0))
                    .andExpect(jsonPath("$.evidence.verifiedLevel").value(2));
        }
        student.get("/api/v1/students/me/skills").andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.slug == 'sql')].verifiedLevel").value(2));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM skill_evidence", Integer.class)).isEqualTo(2);
    }

    private ApiClient student(String email) throws Exception {
        ApiClient student = client();
        student.registerStudent(email, "Test Student").andExpect(status().isCreated());
        return student;
    }

    private String start(ApiClient student, String testId) throws Exception {
        String body = student.post(TESTS + "/" + testId + "/attempts", null).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private String testId(String slug) {
        return jdbc.queryForObject("SELECT id FROM assessments WHERE slug = ?", UUID.class, slug).toString();
    }

    private String attemptStatus(String attemptId) {
        return jdbc.queryForObject("SELECT status FROM attempts WHERE id = ?::uuid", String.class, attemptId);
    }

    private void moveDeadlineToThePast(String attemptId) {
        jdbc.update("""
                UPDATE attempts SET started_at = now() - interval '20 minutes', deadline_at = now() - interval '5 minutes'
                WHERE id = ?::uuid
                """, attemptId);
    }

    /** The answer keys, read straight from the database: the API never returns them. */
    private Map<String, String> keys(String testId) {
        Map<String, String> keys = new java.util.HashMap<>();
        jdbc.query("""
                SELECT q.id, q.answer_key_json ->> 'option' AS key FROM assessment_questions aq
                JOIN questions q ON q.id = aq.question_id WHERE aq.assessment_id = ?::uuid
                """, rs -> {
            keys.put(rs.getString("id"), rs.getString("key"));
        }, testId);
        return keys;
    }

    private static String wrong(String key) {
        return "a".equals(key) ? "b" : "a";
    }
}
