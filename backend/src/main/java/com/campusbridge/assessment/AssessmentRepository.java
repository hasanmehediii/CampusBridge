package com.campusbridge.assessment;

import com.campusbridge.assessment.dto.AssessmentDtos.EvidenceItem;
import com.campusbridge.assessment.dto.AssessmentDtos.OptionView;
import com.campusbridge.learning.dto.LearningDtos.SkillRef;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * SQL for tests, attempts, answers and evidence. Only {@link #gradingRows} reads answer keys, and only to grade on
 * the server.
 */
@Repository
public class AssessmentRepository {

    /** A published test with its frozen totals. {@code level} is 0 for company tests. */
    public record AssessmentRow(UUID id, AssessmentType type, String title, String description, UUID skillId,
                                SkillRef skill, int level, int durationSeconds, int passPercent, int questionCount,
                                int totalPoints, int codingCount) {
    }

    public record AttemptRow(UUID id, UUID assessmentId, UUID studentId, String status, Instant startedAt,
                             Instant deadlineAt, Instant endedAt, String endedBy, String outcome, BigDecimal earned,
                             Integer possible, BigDecimal percent, Instant gradedAt, UUID invitationId) {

        public boolean open() {
            return "IN_PROGRESS".equals(status);
        }
    }

    public record QuestionRow(UUID id, int position, String kind, String label, int points, String prompt) {
    }

    /** Server-only: one frozen question with its key and the candidate's saved choice. */
    public record GradingRow(UUID questionId, String kind, int points, String correctOptionKey,
                             String selectedOptionKey) {
    }

    private static final String ASSESSMENT_SELECT = """
            SELECT a.id, a.type, a.title, a.description_md, a.skill_id, s.slug AS skill_slug, s.name AS skill_name,
                   a.level, a.duration_seconds, a.pass_percent,
                   (SELECT count(*) FROM assessment_questions aq WHERE aq.assessment_id = a.id) AS question_count,
                   (SELECT coalesce(sum(aq.points), 0) FROM assessment_questions aq
                     WHERE aq.assessment_id = a.id) AS total_points,
                   (SELECT count(*) FROM assessment_questions aq JOIN questions q ON q.id = aq.question_id
                     WHERE aq.assessment_id = a.id AND q.kind = 'CODING') AS coding_count
            FROM assessments a LEFT JOIN skills s ON s.id = a.skill_id
            """;

    private static final RowMapper<AssessmentRow> ASSESSMENT = (rs, i) -> new AssessmentRow(
            rs.getObject("id", UUID.class), AssessmentType.valueOf(rs.getString("type")), rs.getString("title"),
            rs.getString("description_md"), rs.getObject("skill_id", UUID.class),
            rs.getString("skill_slug") == null ? null : new SkillRef(rs.getString("skill_slug"),
                    rs.getString("skill_name")), rs.getInt("level"),
            rs.getInt("duration_seconds"), rs.getInt("pass_percent"), rs.getInt("question_count"),
            rs.getInt("total_points"), rs.getInt("coding_count"));

    private static final String ATTEMPT_COLUMNS = """
            id, assessment_id, student_id, status, started_at, deadline_at, ended_at, ended_by, outcome, earned,
            possible, percent, graded_at, invitation_id
            """;

    private static final RowMapper<AttemptRow> ATTEMPT = (rs, i) -> new AttemptRow(rs.getObject("id", UUID.class),
            rs.getObject("assessment_id", UUID.class), rs.getObject("student_id", UUID.class),
            rs.getString("status"), instant(rs, "started_at"), instant(rs, "deadline_at"), instant(rs, "ended_at"),
            rs.getString("ended_by"), rs.getString("outcome"), rs.getBigDecimal("earned"),
            (Integer) rs.getObject("possible"), rs.getBigDecimal("percent"), instant(rs, "graded_at"),
            rs.getObject("invitation_id", UUID.class));

    private final JdbcTemplate jdbc;

    public AssessmentRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ---- Tests ------------------------------------------------------------------------------------------------

    /** Published platform tests in track order, then level. */
    public List<AssessmentRow> findPublishedPlatform() {
        return jdbc.query(ASSESSMENT_SELECT + """
                WHERE a.type = 'PLATFORM' AND a.status = 'PUBLISHED'
                ORDER BY (SELECT min(t.position) FROM tracks t WHERE t.skill_id = a.skill_id) NULLS LAST, s.name,
                         a.level, a.title
                """, ASSESSMENT);
    }

    public Optional<AssessmentRow> findPublishedPlatform(UUID id) {
        return jdbc.query(ASSESSMENT_SELECT + " WHERE a.type = 'PLATFORM' AND a.status = 'PUBLISHED' AND a.id = ?",
                ASSESSMENT, id).stream().findFirst();
    }

    /** A published test of either type. Company tests still need an invitation check by the caller. */
    public Optional<AssessmentRow> findPublished(UUID id) {
        return jdbc.query(ASSESSMENT_SELECT + " WHERE a.status = 'PUBLISHED' AND a.id = ?", ASSESSMENT, id).stream()
                .findFirst();
    }

    /** Any test by id, for an attempt that already exists. */
    public AssessmentRow findById(UUID id) {
        return jdbc.queryForObject(ASSESSMENT_SELECT + " WHERE a.id = ?", ASSESSMENT, id);
    }

    public List<QuestionRow> questions(UUID assessmentId) {
        return jdbc.query("""
                SELECT q.id, aq.position, q.kind, q.label, aq.points, q.prompt_md
                FROM assessment_questions aq JOIN questions q ON q.id = aq.question_id
                WHERE aq.assessment_id = ?
                ORDER BY aq.position
                """, (rs, i) -> new QuestionRow(rs.getObject("id", UUID.class), rs.getInt("position"),
                rs.getString("kind"), rs.getString("label"), rs.getInt("points"), rs.getString("prompt_md")),
                assessmentId);
    }

    /** Options of every question in a test, keyed by question id, in display order. */
    public Map<UUID, List<OptionView>> options(UUID assessmentId) {
        Map<UUID, List<OptionView>> options = new HashMap<>();
        jdbc.query("""
                SELECT o.question_id, o.option_key, o.label
                FROM question_options o JOIN assessment_questions aq ON aq.question_id = o.question_id
                WHERE aq.assessment_id = ?
                ORDER BY o.question_id, o.position
                """, rs -> {
            options.computeIfAbsent(rs.getObject("question_id", UUID.class), k -> new java.util.ArrayList<>())
                    .add(new OptionView(rs.getString("option_key"), rs.getString("label")));
        }, assessmentId);
        return options;
    }

    public Optional<String> questionKind(UUID assessmentId, UUID questionId) {
        return jdbc.query("""
                SELECT q.kind FROM assessment_questions aq JOIN questions q ON q.id = aq.question_id
                WHERE aq.assessment_id = ? AND aq.question_id = ?
                """, (rs, i) -> rs.getString(1), assessmentId, questionId).stream().findFirst();
    }

    public boolean optionExists(UUID questionId, String optionKey) {
        Boolean exists = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM question_options WHERE question_id = ? AND option_key = ?)",
                Boolean.class, questionId, optionKey);
        return Boolean.TRUE.equals(exists);
    }

    public List<GradingRow> gradingRows(UUID attemptId, UUID assessmentId) {
        return jdbc.query("""
                SELECT q.id, q.kind, aq.points, q.answer_key_json ->> 'option' AS correct_option,
                       ans.selected_option_key
                FROM assessment_questions aq
                JOIN questions q ON q.id = aq.question_id
                LEFT JOIN answers ans ON ans.attempt_id = ? AND ans.question_id = q.id
                WHERE aq.assessment_id = ?
                ORDER BY aq.position
                """, (rs, i) -> new GradingRow(rs.getObject("id", UUID.class), rs.getString("kind"),
                rs.getInt("points"), rs.getString("correct_option"), rs.getString("selected_option_key")),
                attemptId, assessmentId);
    }

    // ---- Attempts ---------------------------------------------------------------------------------------------

    public Optional<AttemptRow> findAttempt(UUID id) {
        return jdbc.query("SELECT " + ATTEMPT_COLUMNS + " FROM attempts WHERE id = ?", ATTEMPT, id).stream()
                .findFirst();
    }

    /** Locks the attempt row until the transaction ends, so saves, submit and expiry never interleave. */
    public Optional<AttemptRow> lockAttempt(UUID id) {
        return jdbc.query("SELECT " + ATTEMPT_COLUMNS + " FROM attempts WHERE id = ? FOR UPDATE", ATTEMPT, id)
                .stream().findFirst();
    }

    public Optional<AttemptRow> findOpenAttempt(UUID assessmentId, UUID studentId) {
        return jdbc.query("SELECT " + ATTEMPT_COLUMNS
                        + " FROM attempts WHERE assessment_id = ? AND student_id = ? AND status = 'IN_PROGRESS'",
                ATTEMPT, assessmentId, studentId).stream().findFirst();
    }

    /** The student's attempts on every test, newest first. */
    public List<AttemptRow> attemptsOf(UUID studentId) {
        return jdbc.query("SELECT " + ATTEMPT_COLUMNS
                + " FROM attempts WHERE student_id = ? ORDER BY started_at DESC, id", ATTEMPT, studentId);
    }

    /** Inserts an open attempt unless one is already open; the partial unique index decides. */
    public boolean insertOpenAttempt(UUID id, UUID assessmentId, UUID studentId, Instant startedAt,
                                     Instant deadlineAt) {
        return jdbc.update("""
                INSERT INTO attempts (id, assessment_id, student_id, invitation_id, status, started_at, deadline_at)
                VALUES (?, ?, ?, NULL, 'IN_PROGRESS', ?, ?)
                ON CONFLICT (assessment_id, student_id) WHERE status = 'IN_PROGRESS' DO NOTHING
                """, id, assessmentId, studentId, Timestamp.from(startedAt), Timestamp.from(deadlineAt)) == 1;
    }

    public void saveAnswer(UUID attemptId, UUID questionId, String optionKey, Instant savedAt) {
        jdbc.update("""
                INSERT INTO answers (attempt_id, question_id, selected_option_key, saved_at) VALUES (?, ?, ?, ?)
                ON CONFLICT (attempt_id, question_id)
                DO UPDATE SET selected_option_key = EXCLUDED.selected_option_key, saved_at = EXCLUDED.saved_at
                """, attemptId, questionId, optionKey, Timestamp.from(savedAt));
    }

    public Map<UUID, String> savedChoices(UUID attemptId) {
        Map<UUID, String> choices = new HashMap<>();
        jdbc.query("SELECT question_id, selected_option_key FROM answers WHERE attempt_id = ?",
                rs -> {
                    choices.put(rs.getObject("question_id", UUID.class), rs.getString("selected_option_key"));
                }, attemptId);
        return choices;
    }

    public int answeredCount(UUID attemptId) {
        Integer count = jdbc.queryForObject(
                "SELECT count(*) FROM answers WHERE attempt_id = ? AND selected_option_key IS NOT NULL",
                Integer.class, attemptId);
        return count == null ? 0 : count;
    }

    public void recordQuestionScore(UUID attemptId, UUID questionId, BigDecimal earned) {
        jdbc.update("UPDATE answers SET earned = ? WHERE attempt_id = ? AND question_id = ?", earned, attemptId,
                questionId);
    }

    public void finishAttempt(UUID attemptId, String status, Instant endedAt, String endedBy, AttemptGrade grade,
                              Instant gradedAt) {
        jdbc.update("""
                UPDATE attempts SET status = ?, ended_at = ?, ended_by = ?, outcome = ?, earned = ?, possible = ?,
                       percent = ?, grader_version = ?, graded_at = ?
                WHERE id = ? AND status = 'IN_PROGRESS'
                """, status, Timestamp.from(endedAt), endedBy, grade.outcome().name(), grade.earned(),
                grade.possible(), grade.percent(), grade.graderVersion(),
                gradedAt == null ? null : Timestamp.from(gradedAt), attemptId);
    }

    /** Open attempts whose deadline has passed, for the expiry sweep. */
    public List<UUID> expiredOpenAttempts(Instant now, int limit) {
        return jdbc.queryForList("""
                SELECT id FROM attempts WHERE status = 'IN_PROGRESS' AND deadline_at <= ? ORDER BY deadline_at LIMIT ?
                """, UUID.class, Timestamp.from(now), limit);
    }

    // ---- Evidence ---------------------------------------------------------------------------------------------

    public void insertEvidence(UUID studentId, UUID skillId, int level, UUID assessmentId, UUID attemptId,
                               BigDecimal percent, Instant createdAt) {
        jdbc.update("""
                INSERT INTO skill_evidence (id, student_id, skill_id, level, assessment_id, attempt_id, percent,
                                            created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID(), studentId, skillId, level, assessmentId, attemptId, percent,
                Timestamp.from(createdAt));
    }

    public Optional<Integer> evidenceLevel(UUID attemptId) {
        return jdbc.query("SELECT level FROM skill_evidence WHERE attempt_id = ?", (rs, i) -> rs.getInt(1),
                attemptId).stream().findFirst();
    }

    public List<EvidenceItem> evidenceOf(UUID studentId) {
        return jdbc.query("""
                SELECT e.id, s.slug, s.name, e.level, e.percent, a.id AS assessment_id, a.title, e.attempt_id,
                       e.created_at
                FROM skill_evidence e JOIN skills s ON s.id = e.skill_id JOIN assessments a ON a.id = e.assessment_id
                WHERE e.student_id = ?
                ORDER BY e.created_at DESC, e.id
                """, (rs, i) -> new EvidenceItem(rs.getObject("id", UUID.class),
                new SkillRef(rs.getString("slug"), rs.getString("name")), rs.getInt("level"),
                rs.getBigDecimal("percent"), rs.getObject("assessment_id", UUID.class), rs.getString("title"),
                rs.getObject("attempt_id", UUID.class), instant(rs, "created_at")), studentId);
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }
}
