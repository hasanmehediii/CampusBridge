package com.campusbridge.practice;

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

/** Practice API against real PostgreSQL with the demo content imported. */
class PracticeIntegrationTest extends IntegrationTest {

    private static final String QUESTIONS = "/api/v1/practice/questions";

    @Autowired
    SkillCatalog catalog;

    @Autowired
    LearningContentImporter importer;

    @BeforeEach
    void content() {
        catalog.ensureSeeded();
        assertThat(importer.importAll().failedFiles()).isZero();
    }

    @Test
    void listsOnlyPracticeQuestionsWithoutAnswersInTrackOrder() throws Exception {
        ApiClient student = student("practice-list@example.com");

        String all = student.get(QUESTIONS + "?size=100").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(jdbc.queryForObject(
                        "SELECT count(*) FROM questions WHERE purpose = 'PRACTICE'", Integer.class)))
                .andExpect(jsonPath("$.items[0].skill.slug").value("programming-fundamentals"))
                .andExpect(jsonPath("$.items[0].difficulty").value("EASY"))
                .andReturn().getResponse().getContentAsString();
        // Prompts may use words like "answer", so the check is on field names: a summary carries no key or case.
        List<Map<String, Object>> items = JsonPath.read(all, "$.items");
        assertThat(items).allSatisfy(item -> assertThat(item.keySet())
                .containsExactlyInAnyOrder("id", "kind", "label", "difficulty", "points", "skill", "preview"));

        student.get(QUESTIONS + "?skill=sql&page=0&size=4").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(jdbc.queryForObject("""
                        SELECT count(*) FROM questions q JOIN skills s ON s.id = q.skill_id
                        WHERE q.purpose = 'PRACTICE' AND s.slug = 'sql'
                        """, Integer.class)))
                .andExpect(jsonPath("$.items.length()").value(4))
                .andExpect(jsonPath("$.items[0].skill.slug").value("sql"))
                .andExpect(jsonPath("$.items[0].preview").isNotEmpty());
        student.get(QUESTIONS + "?skill=no-such-skill").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void mcqDetailHidesTheKeyAndAnswerGivesFeedbackWithoutEvidence() throws Exception {
        ApiClient student = student("practice-mcq@example.com");
        String id = questionId("sql-p-having");

        String detail = student.get(QUESTIONS + "/" + id).andExpect(status().isOk())
                .andExpect(jsonPath("$.kind").value("MCQ"))
                .andExpect(jsonPath("$.options.length()").value(4))
                .andExpect(jsonPath("$.options[1].key").value("b"))
                .andExpect(jsonPath("$.options[1].label").value("HAVING"))
                .andExpect(jsonPath("$.sampleCases.length()").value(0))
                .andReturn().getResponse().getContentAsString();
        assertThat(detail).doesNotContain("answer").doesNotContain("explanation").doesNotContain("WHERE runs before");

        student.post(QUESTIONS + "/" + id + "/answer", "{\"optionKey\":\"a\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.correctOptionKey").value("b"))
                .andExpect(jsonPath("$.explanationMarkdown").isNotEmpty());
        student.post(QUESTIONS + "/" + id + "/answer", "{\"optionKey\":\"b\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true));

        assertThat(jdbc.queryForObject("SELECT count(*) FROM student_skills", Integer.class)).isZero();
    }

    @Test
    void codingDetailShowsSamplesOnlyAndCannotBeAnswered() throws Exception {
        ApiClient student = student("practice-coding@example.com");
        String id = questionId("dsa-c-balanced-brackets");
        int samples = jdbc.queryForObject("SELECT count(*) FROM coding_cases WHERE question_id = ?::uuid AND NOT hidden",
                Integer.class, id);

        String detail = student.get(QUESTIONS + "/" + id).andExpect(status().isOk())
                .andExpect(jsonPath("$.kind").value("CODING"))
                .andExpect(jsonPath("$.language").value("python3"))
                .andExpect(jsonPath("$.judgeAvailable").value(false))
                .andExpect(jsonPath("$.availableLanguages.length()").value(0))
                .andExpect(jsonPath("$.options.length()").value(0))
                .andExpect(jsonPath("$.sampleCases.length()").value(samples))
                .andReturn().getResponse().getContentAsString();
        assertThat(samples).isPositive();
        assertThat(detail).doesNotContain("hidden", "weight", "referenceSolution", "stack.append");
        // Every case sent is a sample case, in order.
        java.util.List<String> sentInputs = com.jayway.jsonpath.JsonPath.read(detail, "$.sampleCases[*].input");
        assertThat(sentInputs).containsExactlyElementsOf(jdbc.queryForList(
                "SELECT input FROM coding_cases WHERE question_id = ?::uuid AND NOT hidden ORDER BY position",
                String.class, id));
        List<String> demoOutputs = com.jayway.jsonpath.JsonPath.read(detail, "$.sampleCases[*].demoOutput");
        assertThat(demoOutputs).containsExactlyElementsOf(jdbc.queryForList(
                "SELECT expected FROM coding_cases WHERE question_id = ?::uuid AND NOT hidden ORDER BY position",
                String.class, id));

        student.post(QUESTIONS + "/" + id + "/answer", "{\"optionKey\":\"a\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_QUESTION_KIND"));
    }

    @Test
    void rejectsAssessmentQuestionsOtherRolesAnonymousCsrfAndBadInput() throws Exception {
        String assessmentQuestion = questionId("sql-a-index");
        String practice = questionId("sql-p-having");
        ApiClient student = student("practice-negative@example.com");

        student.get(QUESTIONS + "/" + assessmentQuestion).andExpect(status().isNotFound());
        student.post(QUESTIONS + "/" + assessmentQuestion + "/answer", "{\"optionKey\":\"a\"}")
                .andExpect(status().isNotFound());
        student.get(QUESTIONS + "/" + UUID.randomUUID()).andExpect(status().isNotFound());
        student.post(QUESTIONS + "/" + practice + "/answer", "{\"optionKey\":\"z\"}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("UNKNOWN_OPTION"));
        student.post(QUESTIONS + "/" + practice + "/answer", "{}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        student.postWithoutCsrf(QUESTIONS + "/" + practice + "/answer", "{\"optionKey\":\"b\"}")
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));

        ApiClient recruiter = client();
        recruiter.registerRecruiter("hr-practice@example.com", "Practice Org").andExpect(status().isCreated());
        recruiter.get(QUESTIONS).andExpect(status().isForbidden());
        recruiter.post(QUESTIONS + "/" + practice + "/answer", "{\"optionKey\":\"b\"}")
                .andExpect(status().isForbidden());

        client().get(QUESTIONS).andExpect(status().isUnauthorized());
    }

    @Test
    void codingRunsRequireAStudentWithCsrfAndReturnUnavailableWhenDisabled() throws Exception {
        String codingPath = QUESTIONS + "/" + questionId("prog-c-even-sum") + "/code-runs";
        String assessmentPath = QUESTIONS + "/" + questionId("sql-a-index") + "/code-runs";
        String mcqPath = QUESTIONS + "/" + questionId("sql-p-having") + "/code-runs";
        String valid = """
                {"source":"print(input())","mode":"CUSTOM","cases":[{"input":"test"}]}
                """;
        ApiClient student = student("code-run@example.com");
        student.post(codingPath, valid).andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("JUDGE_DISABLED"));
        student.post(codingPath, "{\"source\":\"public class Main {}\",\"mode\":\"SAMPLES\",\"language\":\"java\"}")
                .andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.code").value("JUDGE_DISABLED"));
        student.post(codingPath, valid.replace("{\"input\":\"test\"}", "null")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        student.post(codingPath, valid.replace("{\"input\":\"test\"}", "{}")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("cases[0].input"));
        student.postWithoutCsrf(codingPath, valid).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));
        student.post(assessmentPath, valid).andExpect(status().isNotFound());
        student.post(mcqPath, valid).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_QUESTION_KIND"));

        ApiClient recruiter = client();
        recruiter.registerRecruiter("hr-coding@example.com", "Coding Org").andExpect(status().isCreated());
        recruiter.post(codingPath, valid).andExpect(status().isForbidden());
        client().post(codingPath, valid).andExpect(status().isUnauthorized());
    }

    @Test
    void previewDropsMarkdownAndCodeLines() {
        assertThat(PracticeService.preview("```sql\nSELECT 1;\n```\nWhich **clause** filters `groups`?"))
                .isEqualTo("Which clause filters groups?");
        assertThat(PracticeService.preview("x".repeat(200))).hasSize(140).endsWith("…");
    }

    private ApiClient student(String email) throws Exception {
        ApiClient student = client();
        student.registerStudent(email, "Practice Student").andExpect(status().isCreated());
        return student;
    }

    private String questionId(String slug) {
        return jdbc.queryForObject("SELECT id FROM questions WHERE slug = ?", UUID.class, slug).toString();
    }
}
