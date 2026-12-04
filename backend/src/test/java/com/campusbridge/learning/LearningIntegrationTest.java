package com.campusbridge.learning;

import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import com.campusbridge.learning.LearningContentImporter.ImportResult;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Learning API against real PostgreSQL with the real demo content imported. */
class LearningIntegrationTest extends IntegrationTest {

    @Autowired
    SkillCatalog catalog;

    @Autowired
    LearningContentImporter importer;

    @BeforeEach
    void content() {
        catalog.ensureSeeded();
        ImportResult result = importer.importAll();
        assertThat(result.failedFiles()).isZero();
    }

    @Test
    void importIsIdempotentAndKeepsIds() {
        UUID trackId = jdbc.queryForObject("SELECT id FROM tracks WHERE slug = 'sql'", UUID.class);
        int questions = count("questions");
        int lessons = count("lessons");

        ImportResult again = importer.importAll();

        assertThat(again.failedFiles()).isZero();
        assertThat(again.newQuestions()).isZero();
        assertThat(count("questions")).isEqualTo(questions);
        assertThat(count("lessons")).isEqualTo(lessons);
        assertThat(jdbc.queryForObject("SELECT id FROM tracks WHERE slug = 'sql'", UUID.class)).isEqualTo(trackId);
        assertThat(catalog.ensureSeeded()).isZero();
        // Every fixture question is stored, and MCQ answer keys are kept server-side.
        assertThat(jdbc.queryForObject("SELECT count(*) FROM questions WHERE kind = 'MCQ' AND answer_key_json IS NULL",
                Integer.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM coding_cases WHERE hidden", Integer.class)).isPositive();
    }

    @Test
    void backfillsReferenceDataForExistingCodingQuestionsWithoutChangingTheirIds() {
        UUID questionId = jdbc.queryForObject("SELECT id FROM questions WHERE slug = 'prog-c-even-sum'", UUID.class);
        List<UUID> caseIds = jdbc.queryForList("SELECT id FROM coding_cases WHERE question_id = ? ORDER BY position",
                UUID.class, questionId);
        int codingQuestions = jdbc.queryForObject(
                "SELECT count(*) FROM questions WHERE purpose = 'PRACTICE' AND kind = 'CODING'", Integer.class);
        int codingCases = count("coding_cases");
        assertThat(count("demo_coding_references")).isEqualTo(codingQuestions);
        assertThat(count("demo_coding_case_results")).isEqualTo(codingCases);

        // Simulate a database upgraded from the previous seed on a disposable test database.
        jdbc.update("DELETE FROM demo_coding_case_results");
        jdbc.update("DELETE FROM demo_coding_references");
        ImportResult again = importer.importAll();

        assertThat(again.failedFiles()).isZero();
        assertThat(again.newQuestions()).isZero();
        assertThat(count("demo_coding_references")).isEqualTo(codingQuestions);
        assertThat(count("demo_coding_case_results")).isEqualTo(codingCases);
        assertThat(jdbc.queryForObject("SELECT id FROM questions WHERE slug = 'prog-c-even-sum'", UUID.class))
                .isEqualTo(questionId);
        assertThat(jdbc.queryForList("SELECT id FROM coding_cases WHERE question_id = ? ORDER BY position", UUID.class, questionId))
                .containsExactlyElementsOf(caseIds);
    }

    @Test
    void legacyAiMlSlugIsRenamedInPlaceOrDroppedWhenUnused() {
        // A database seeded by an early build has ai-ml-theory with tracks and questions pointing at it.
        UUID id = jdbc.queryForObject("SELECT id FROM skills WHERE slug = 'ai-ml'", UUID.class);
        jdbc.update("UPDATE skills SET slug = 'ai-ml-theory' WHERE id = ?", id);

        catalog.ensureSeeded();
        assertThat(jdbc.queryForObject("SELECT id FROM skills WHERE slug = 'ai-ml'", UUID.class)).isEqualTo(id);
        assertThat(count("skills")).isEqualTo(SkillCatalog.SKILLS.size());

        // When ai-ml already exists, an unused legacy row is removed.
        jdbc.update("INSERT INTO skills (id, slug, name, category, created_at) VALUES (?, 'ai-ml-theory', 'Old', 'X', now())",
                UUID.randomUUID());
        catalog.ensureSeeded();
        assertThat(count("skills")).isEqualTo(SkillCatalog.SKILLS.size());
    }

    @Test
    void studentReadsSkillsTracksAndLessonsWithoutAnswerKeys() throws Exception {
        ApiClient student = signedInStudent("learner@example.com");

        student.get("/api/v1/skills").andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(SkillCatalog.SKILLS.size()))
                .andExpect(jsonPath("$[?(@.slug=='sql')].name").value("SQL and Databases"));

        String tracks = student.get("/api/v1/tracks").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(count("tracks")))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.items[0].slug").value("programming-fundamentals"))
                .andExpect(jsonPath("$.items[0].completedLessonCount").value(0))
                .andReturn().getResponse().getContentAsString();
        assertThat(tracks).doesNotContain("answer").doesNotContain("hidden");

        student.get("/api/v1/tracks?page=1&size=2").andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].slug").value("sql"));

        String sqlTrackId = trackId("sql");
        String track = student.get("/api/v1/tracks/" + sqlTrackId).andExpect(status().isOk())
                .andExpect(jsonPath("$.skill.slug").value("sql"))
                .andExpect(jsonPath("$.lessonCount").value(sqlLessons()))
                .andExpect(jsonPath("$.modules[0].lessons[0].slug").value("select-where-order-by"))
                .andExpect(jsonPath("$.modules[0].lessons[0].completed").value(false))
                .andReturn().getResponse().getContentAsString();
        assertThat(track).doesNotContain("answer");

        String first = lessonId("select-where-order-by");
        String second = lessonId("joins-and-grouping");
        String lesson = student.get("/api/v1/lessons/" + first).andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("SELECT, WHERE and ORDER BY"))
                .andExpect(jsonPath("$.track.id").value(sqlTrackId))
                .andExpect(jsonPath("$.previousLessonId").doesNotExist())
                .andExpect(jsonPath("$.nextLessonId").value(second))
                .andExpect(jsonPath("$.completed").value(false))
                .andReturn().getResponse().getContentAsString();
        assertThat((String) JsonPath.read(lesson, "$.bodyMarkdown")).startsWith("# SELECT, WHERE and ORDER BY");
        student.get("/api/v1/lessons/" + second).andExpect(status().isOk())
                .andExpect(jsonPath("$.previousLessonId").value(first))
                .andExpect(jsonPath("$.nextLessonId").value(lessonId("distinct-limit-and-filter-patterns")));
    }

    @Test
    void progressIsIdempotentPersistsAndBelongsToTheStudent() throws Exception {
        ApiClient student = signedInStudent("progress@example.com");
        String lesson = lessonId("select-where-order-by");
        String path = "/api/v1/lessons/" + lesson + "/progress";

        String firstSave = student.put(path, "{\"completed\":true}").andExpect(status().isOk())
                .andExpect(jsonPath("$.lessonId").value(lesson))
                .andExpect(jsonPath("$.completed").value(true))
                .andReturn().getResponse().getContentAsString();
        String completedAt = JsonPath.read(firstSave, "$.completedAt");
        student.put(path, "{\"completed\":true}").andExpect(status().isOk())
                .andExpect(jsonPath("$.completedAt").value(completedAt));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM lesson_progress", Integer.class)).isEqualTo(1);

        // A fresh session for the same student (as after a reload or restart) sees the saved progress.
        ApiClient again = client();
        again.login("progress@example.com", "correct-horse-battery").andExpect(status().isOk());
        again.get("/api/v1/lessons/" + lesson).andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(true))
                .andExpect(jsonPath("$.completedAt").value(completedAt));
        again.get("/api/v1/tracks/" + trackId("sql")).andExpect(status().isOk())
                .andExpect(jsonPath("$.completedLessonCount").value(1))
                .andExpect(jsonPath("$.modules[0].lessons[0].completed").value(true));

        // Another student does not see it.
        ApiClient other = signedInStudent("other@example.com");
        other.get("/api/v1/lessons/" + lesson).andExpect(jsonPath("$.completed").value(false));
        other.get("/api/v1/tracks/" + trackId("sql")).andExpect(jsonPath("$.completedLessonCount").value(0));

        student.put(path, "{\"completed\":false}").andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(false))
                .andExpect(jsonPath("$.completedAt").doesNotExist());

        // Completion is progress only: no verified skill evidence.
        assertThat(jdbc.queryForObject("SELECT count(*) FROM student_skills WHERE verified_level > 0",
                Integer.class)).isZero();
    }

    @Test
    void rejectsAnonymousOtherRolesMissingCsrfBadInputAndUnpublishedContent() throws Exception {
        String lesson = lessonId("select-where-order-by");
        String path = "/api/v1/lessons/" + lesson + "/progress";

        ApiClient anonymous = client();
        for (String get : List.of("/api/v1/skills", "/api/v1/tracks", "/api/v1/lessons/" + lesson)) {
            anonymous.get(get).andExpect(status().isUnauthorized());
        }

        ApiClient recruiter = client();
        recruiter.registerRecruiter("hr-learning@example.com", "Learning Org").andExpect(status().isCreated());
        recruiter.get("/api/v1/tracks").andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].completedLessonCount").value(0));
        recruiter.put(path, "{\"completed\":true}").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        ApiClient student = signedInStudent("negative@example.com");
        student.postWithoutCsrf(path, "{\"completed\":true}").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));
        student.put(path, "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        student.put("/api/v1/lessons/" + UUID.randomUUID() + "/progress", "{\"completed\":true}")
                .andExpect(status().isNotFound());
        student.get("/api/v1/tracks/" + UUID.randomUUID()).andExpect(status().isNotFound());
        student.get("/api/v1/lessons/not-a-uuid").andExpect(status().isBadRequest());

        jdbc.update("UPDATE lessons SET published = false WHERE slug = 'select-where-order-by'");
        student.get("/api/v1/lessons/" + lesson).andExpect(status().isNotFound());
        student.put(path, "{\"completed\":true}").andExpect(status().isNotFound());
        student.get("/api/v1/tracks/" + trackId("sql")).andExpect(jsonPath("$.lessonCount").value(sqlLessons() - 1));
        student.get("/api/v1/lessons/" + lessonId("joins-and-grouping"))
                .andExpect(jsonPath("$.previousLessonId").doesNotExist());

        int tracks = count("tracks");
        jdbc.update("UPDATE tracks SET published = false WHERE slug = 'sql'");
        student.get("/api/v1/tracks/" + trackId("sql")).andExpect(status().isNotFound());
        student.get("/api/v1/tracks").andExpect(jsonPath("$.total").value(tracks - 1));
    }

    private ApiClient signedInStudent(String email) throws Exception {
        ApiClient student = client();
        student.registerStudent(email, "Learner").andExpect(status().isCreated());
        return student;
    }

    /** Lessons of the SQL track in the imported content, published or not. */
    private int sqlLessons() {
        return jdbc.queryForObject("""
                SELECT count(*) FROM lessons l JOIN modules m ON m.id = l.module_id JOIN tracks t ON t.id = m.track_id
                WHERE t.slug = 'sql'
                """, Integer.class);
    }

    private String trackId(String slug) {
        return jdbc.queryForObject("SELECT id FROM tracks WHERE slug = ?", UUID.class, slug).toString();
    }

    private String lessonId(String slug) {
        return jdbc.queryForObject("SELECT id FROM lessons WHERE slug = ?", UUID.class, slug).toString();
    }

    private int count(String table) {
        return jdbc.queryForObject("SELECT count(*) FROM " + table, Integer.class);
    }
}
