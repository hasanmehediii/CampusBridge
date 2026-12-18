package com.campusbridge.practice;

import com.campusbridge.learning.dto.LearningDtos.SkillRef;
import com.campusbridge.practice.dto.PracticeDtos.OptionResponse;
import com.campusbridge.practice.dto.PracticeDtos.SampleCase;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Platform practice questions: {@code purpose = 'PRACTICE'} and no owner organization. Assessment and company
 * questions are never visible here. Only {@link #findAnswer} reads the answer key and explanation.
 */
@Repository
public class PracticeRepository {

    public record QuestionRow(UUID id, String kind, String label, String difficulty, int points, SkillRef skill,
                              String prompt, String language) {
    }

    /** The private part of an MCQ, read only to grade an answer. */
    public record AnswerRow(String kind, String correctOptionKey, String explanation) {
    }

    record CodingCase(String input, String expected, boolean hidden) {
    }

    private static final String VISIBLE = "q.purpose = 'PRACTICE' AND q.owner_org_id IS NULL";

    /** Questions follow track order, then difficulty. */
    private static final String ORDER = """
            ORDER BY (SELECT min(t.position) FROM tracks t WHERE t.skill_id = q.skill_id AND t.published) NULLS LAST,
                     s.name, CASE q.difficulty WHEN 'EASY' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END, q.slug, q.id
            """;

    private static final RowMapper<QuestionRow> QUESTION = (rs, i) -> new QuestionRow(rs.getObject("id", UUID.class),
            rs.getString("kind"), rs.getString("label"), rs.getString("difficulty"), rs.getInt("points"),
            new SkillRef(rs.getString("skill_slug"), rs.getString("skill_name")), rs.getString("prompt_md"),
            rs.getString("language"));

    private final JdbcTemplate jdbc;

    public PracticeRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public long count(String skillSlug) {
        Long count = jdbc.queryForObject("""
                SELECT count(*) FROM questions q JOIN skills s ON s.id = q.skill_id
                WHERE %s AND (?::text IS NULL OR s.slug = ?::text)
                """.formatted(VISIBLE), Long.class, skillSlug, skillSlug);
        return count == null ? 0 : count;
    }

    public List<QuestionRow> find(String skillSlug, int limit, long offset) {
        return jdbc.query("""
                SELECT q.id, q.kind, q.label, q.difficulty, q.points, s.slug AS skill_slug, s.name AS skill_name,
                       q.prompt_md, q.language
                FROM questions q JOIN skills s ON s.id = q.skill_id
                WHERE %s AND (?::text IS NULL OR s.slug = ?::text)
                %s
                LIMIT ? OFFSET ?
                """.formatted(VISIBLE, ORDER), QUESTION, skillSlug, skillSlug, limit, offset);
    }

    public Optional<QuestionRow> findById(UUID id) {
        return jdbc.query("""
                SELECT q.id, q.kind, q.label, q.difficulty, q.points, s.slug AS skill_slug, s.name AS skill_name,
                       q.prompt_md, q.language
                FROM questions q JOIN skills s ON s.id = q.skill_id
                WHERE %s AND q.id = ?
                """.formatted(VISIBLE), QUESTION, id).stream().findFirst();
    }

    public List<OptionResponse> findOptions(UUID questionId) {
        return jdbc.query("SELECT option_key, label FROM question_options WHERE question_id = ? ORDER BY position",
                (rs, i) -> new OptionResponse(rs.getString("option_key"), rs.getString("label")), questionId);
    }

    List<SampleCase> findSampleCases(UUID questionId) {
        return jdbc.query("""
                SELECT c.input, c.expected, r.stdout FROM coding_cases c
                LEFT JOIN demo_coding_case_results r ON r.case_id = c.id
                WHERE c.question_id = ? AND NOT c.hidden ORDER BY c.position
                """, (rs, i) -> new SampleCase(rs.getString("input"), rs.getString("expected"), rs.getString("stdout")),
                questionId);
    }

    /** The grade operation is the only caller allowed to include hidden cases. */
    List<CodingCase> findCodingCases(UUID questionId, boolean includeHidden) {
        return jdbc.query("""
                SELECT input, expected, hidden FROM coding_cases
                WHERE question_id = ? AND (? OR NOT hidden) ORDER BY position
                """, (rs, i) -> new CodingCase(rs.getString("input"), rs.getString("expected"), rs.getBoolean("hidden")),
                questionId, includeHidden);
    }

    public Optional<AnswerRow> findAnswer(UUID questionId) {
        return jdbc.query("""
                SELECT q.kind, q.answer_key_json ->> 'option' AS correct_option, q.explanation_md
                FROM questions q WHERE %s AND q.id = ?
                """.formatted(VISIBLE), (rs, i) -> new AnswerRow(rs.getString("kind"),
                rs.getString("correct_option"), rs.getString("explanation_md")), questionId).stream().findFirst();
    }

    public boolean optionExists(UUID questionId, String optionKey) {
        Boolean exists = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM question_options WHERE question_id = ? AND option_key = ?)",
                Boolean.class, questionId, optionKey);
        return Boolean.TRUE.equals(exists);
    }
}
