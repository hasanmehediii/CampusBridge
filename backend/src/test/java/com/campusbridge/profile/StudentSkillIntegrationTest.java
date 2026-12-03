package com.campusbridge.profile;

import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class StudentSkillIntegrationTest extends IntegrationTest {

    private static final String SKILLS = "/api/v1/students/me/skills";

    @Autowired
    StudentSkillService skills;

    @Autowired
    TransactionTemplate tx;

    private final UUID java = UUID.randomUUID();
    private final UUID sql = UUID.randomUUID();

    @BeforeEach
    void catalog() {
        insertSkill(java, "java", "Java", "Programming");
        insertSkill(sql, "sql", "SQL", "Databases");
    }

    @Test
    void studentReplacesDeclaredSkillsWithoutTouchingVerifiedLevels() throws Exception {
        ApiClient student = client();
        student.registerStudent("skills@example.com", "Skills").andExpect(status().isCreated());
        UUID studentId = studentId("skills@example.com");

        student.put(SKILLS, body(java, 3, sql, 2)).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        Instant evidenceAt = Instant.parse("2026-12-01T10:00:00Z");
        tx.executeWithoutResult(s -> skills.raiseVerifiedLevel(studentId, sql, 1, evidenceAt));

        // Dropping SQL from the declared list keeps the row because it has verified evidence.
        student.put(SKILLS, """
                {"skills":[{"skillId":"%s","level":1}]}
                """.formatted(java)).andExpect(status().isOk());

        String list = student.get(SKILLS).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andReturn().getResponse().getContentAsString();
        assertThat(((Integer) field(list, "java", "declaredLevel"))).isEqualTo(1);
        assertThat(((Integer) field(list, "java", "verifiedLevel"))).isZero();
        assertThat(((Integer) field(list, "sql", "declaredLevel"))).isZero();
        assertThat(((Integer) field(list, "sql", "verifiedLevel"))).isEqualTo(1);
        assertThat(((String) field(list, "sql", "evidenceAt"))).startsWith("2026-12-01T10:00");

        student.put(SKILLS, "{\"skills\":[]}").andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void rejectsUnknownDuplicateAndOutOfRangeSkillsAndOtherRoles() throws Exception {
        ApiClient student = client();
        student.registerStudent("bad-skills@example.com", "Bad").andExpect(status().isCreated());

        student.put(SKILLS, body(UUID.randomUUID(), 1, java, 1)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("UNKNOWN_SKILL"));
        student.put(SKILLS, body(java, 1, java, 2)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("DUPLICATE_SKILL"));
        student.put(SKILLS, body(java, 4, sql, 0)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        // A client cannot send a verified level: unknown fields are ignored, the value never stored.
        student.put(SKILLS, """
                {"skills":[{"skillId":"%s","level":1,"verifiedLevel":3}]}
                """.formatted(java)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].verifiedLevel").value(0));

        ApiClient recruiter = client();
        recruiter.registerRecruiter("hr-skills@example.com", "Skill Org").andExpect(status().isCreated());
        recruiter.get(SKILLS).andExpect(status().isForbidden());
        client().get(SKILLS).andExpect(status().isUnauthorized());
    }

    @Test
    void verifiedLevelOnlyGoesUpAndNeedsATransaction() throws Exception {
        client().registerStudent("evidence@example.com", "Evidence").andExpect(status().isCreated());
        UUID studentId = studentId("evidence@example.com");
        Instant first = Instant.parse("2026-12-01T00:00:00Z");
        Instant later = Instant.parse("2026-12-02T00:00:00Z");

        assertThat(raise(studentId, java, 2, first)).isEqualTo(2);
        assertThat(raise(studentId, java, 1, later)).isEqualTo(2);
        assertThat(jdbc.queryForObject("SELECT evidence_at FROM student_skills WHERE student_id = ? AND skill_id = ?",
                Timestamp.class, studentId, java).toInstant()).isEqualTo(first);
        assertThat(raise(studentId, java, 3, later)).isEqualTo(3);
        assertThat(skills.verifiedLevels(studentId)).containsEntry(java, 3).doesNotContainKey(sql);

        assertThatThrownBy(() -> skills.raiseVerifiedLevel(studentId, sql, 1, later))
                .isInstanceOf(IllegalTransactionStateException.class);
        assertThatThrownBy(() -> tx.execute(s -> skills.raiseVerifiedLevel(studentId, sql, 4, later)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private static Object field(String json, String slug, String name) {
        java.util.List<Object> values = JsonPath.read(json, "$[?(@.slug=='" + slug + "')]." + name);
        return values.get(0);
    }

    private int raise(UUID studentId, UUID skillId, int level, Instant at) {
        Integer result = tx.execute(s -> skills.raiseVerifiedLevel(studentId, skillId, level, at));
        return result == null ? -1 : result;
    }

    private void insertSkill(UUID id, String slug, String name, String category) {
        jdbc.update("INSERT INTO skills (id, slug, name, category, created_at) VALUES (?, ?, ?, ?, now())",
                id, slug, name, category);
    }

    private UUID studentId(String email) {
        return jdbc.queryForObject("SELECT id FROM users WHERE email = ?", UUID.class, email);
    }

    private static String body(UUID a, int levelA, UUID b, int levelB) {
        return """
                {"skills":[{"skillId":"%s","level":%d},{"skillId":"%s","level":%d}]}
                """.formatted(a, levelA, b, levelB);
    }
}
