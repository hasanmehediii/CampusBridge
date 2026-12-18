package com.campusbridge.assessment;

import com.campusbridge.assessment.dto.AssessmentDtos.OptionView;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyQuestionView;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyResult;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyTestSummary;
import com.campusbridge.assessment.dto.CompanyTestDtos.StudentInvitation;
import com.campusbridge.learning.dto.LearningDtos.SkillRef;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * SQL for company tests: authoring, invitations and results. Every recruiter query is scoped by
 * {@code owner_org_id}, so another organization's test is simply not found.
 */
@Repository
public class CompanyTestRepository {

    /** A company test as stored, any status. */
    public record TestRow(UUID id, UUID orgId, String title, String description, UUID skillId, SkillRef skill,
                          String status, int durationSeconds, int passPercent, Instant createdAt,
                          Instant publishedAt) {

        public boolean draft() {
            return "DRAFT".equals(status);
        }
    }

    /** The invitation row, read for update while a candidate starts. */
    public record InvitationRow(UUID id, UUID assessmentId, UUID studentId, UUID applicationId, String status,
                                Instant expiresAt) {
    }

    /** A question to insert: options in display order, the correct one by key. */
    public record NewQuestion(String prompt, List<String> options, String correctKey, int points) {
    }

    private static final String TEST_SELECT = """
            SELECT a.id, a.owner_org_id, a.title, a.description_md, a.skill_id, s.slug AS skill_slug,
                   s.name AS skill_name, a.status, a.duration_seconds, a.pass_percent, a.created_at, a.published_at
            FROM assessments a LEFT JOIN skills s ON s.id = a.skill_id
            """;

    private static final RowMapper<TestRow> TEST = (rs, i) -> new TestRow(rs.getObject("id", UUID.class),
            rs.getObject("owner_org_id", UUID.class), rs.getString("title"), rs.getString("description_md"),
            rs.getObject("skill_id", UUID.class), skill(rs), rs.getString("status"), rs.getInt("duration_seconds"),
            rs.getInt("pass_percent"), instant(rs, "created_at"), instant(rs, "published_at"));

    private static final String RESULT_SELECT = """
            SELECT i.id AS invitation_id, a.id AS assessment_id, a.title AS assessment_title, a.pass_percent,
                   i.application_id, i.student_id, u.display_name, i.status AS invitation_status, i.created_at,
                   i.expires_at, t.id AS attempt_id, t.status AS attempt_status, t.started_at, t.ended_at,
                   t.ended_by, t.outcome, t.earned, t.possible, t.percent
            FROM assessment_invitations i
            JOIN assessments a ON a.id = i.assessment_id
            JOIN users u ON u.id = i.student_id
            LEFT JOIN attempts t ON t.invitation_id = i.id
            """;

    private final JdbcTemplate jdbc;

    public CompanyTestRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ---- Tests ------------------------------------------------------------------------------------------------

    public Optional<UUID> skillId(String slug) {
        return jdbc.query("SELECT id FROM skills WHERE slug = ?", (rs, i) -> rs.getObject(1, UUID.class), slug)
                .stream().findFirst();
    }

    public List<CompanyTestSummary> findAll(UUID orgId) {
        return jdbc.query("""
                SELECT a.id, a.title, s.slug AS skill_slug, s.name AS skill_name, a.status, a.duration_seconds,
                       a.pass_percent, a.created_at, a.published_at,
                       (SELECT count(*) FROM assessment_questions aq WHERE aq.assessment_id = a.id) AS question_count,
                       (SELECT coalesce(sum(aq.points), 0) FROM assessment_questions aq
                         WHERE aq.assessment_id = a.id) AS total_points,
                       (SELECT count(*) FROM assessment_invitations i WHERE i.assessment_id = a.id) AS invited_count,
                       (SELECT count(*) FROM attempts t WHERE t.assessment_id = a.id AND t.status = 'GRADED')
                           AS graded_count
                FROM assessments a LEFT JOIN skills s ON s.id = a.skill_id
                WHERE a.type = 'COMPANY' AND a.owner_org_id = ?
                ORDER BY a.created_at DESC, a.id
                """, (rs, i) -> new CompanyTestSummary(rs.getObject("id", UUID.class), rs.getString("title"),
                skill(rs), rs.getString("status"), rs.getInt("duration_seconds"), rs.getInt("pass_percent"),
                rs.getInt("question_count"), rs.getInt("total_points"), rs.getInt("invited_count"),
                rs.getInt("graded_count"), instant(rs, "created_at"), instant(rs, "published_at")), orgId);
    }

    public Optional<TestRow> find(UUID orgId, UUID testId) {
        return jdbc.query(TEST_SELECT + " WHERE a.type = 'COMPANY' AND a.owner_org_id = ? AND a.id = ?", TEST, orgId,
                testId).stream().findFirst();
    }

    /** Locks the test row so edits, publishing and invitations never interleave. */
    public Optional<TestRow> lock(UUID orgId, UUID testId) {
        return jdbc.query(TEST_SELECT + " WHERE a.type = 'COMPANY' AND a.owner_org_id = ? AND a.id = ? FOR UPDATE OF a",
                TEST, orgId, testId).stream().findFirst();
    }

    public void insert(UUID id, UUID orgId, String title, String description, UUID skillId, int durationSeconds,
                       int passPercent, UUID createdBy, Instant now) {
        jdbc.update("""
                INSERT INTO assessments (id, slug, type, owner_org_id, skill_id, level, title, description_md,
                                         duration_seconds, pass_percent, status, created_by, created_at, updated_at)
                VALUES (?, NULL, 'COMPANY', ?, ?, NULL, ?, ?, ?, ?, 'DRAFT', ?, ?, ?)
                """, id, orgId, skillId, title, description, durationSeconds, passPercent, createdBy,
                Timestamp.from(now), Timestamp.from(now));
    }

    public void update(UUID id, String title, String description, UUID skillId, int durationSeconds,
                       int passPercent, Instant now) {
        jdbc.update("""
                UPDATE assessments SET title = ?, description_md = ?, skill_id = ?, duration_seconds = ?,
                       pass_percent = ?, updated_at = ?
                WHERE id = ? AND status = 'DRAFT'
                """, title, description, skillId, durationSeconds, passPercent, Timestamp.from(now), id);
        // The questions of a draft are filed under the test's skill.
        jdbc.update("""
                UPDATE questions SET skill_id = ?, updated_at = ?
                WHERE id IN (SELECT question_id FROM assessment_questions WHERE assessment_id = ?)
                """, skillId, Timestamp.from(now), id);
    }

    public void publish(UUID id, Instant now) {
        jdbc.update("UPDATE assessments SET status = 'PUBLISHED', published_at = ?, updated_at = ? WHERE id = ?"
                + " AND status = 'DRAFT'", Timestamp.from(now), Timestamp.from(now), id);
    }

    // ---- Questions --------------------------------------------------------------------------------------------

    public int questionCount(UUID testId) {
        Integer count = jdbc.queryForObject("SELECT count(*) FROM assessment_questions WHERE assessment_id = ?",
                Integer.class, testId);
        return count == null ? 0 : count;
    }

    /**
     * Replaces the question list of a draft. A draft cannot be started, so its questions have no answers and are
     * used by no other test: the old ones are deleted.
     */
    public void replaceQuestions(UUID testId, UUID orgId, UUID skillId, List<NewQuestion> questions, Instant now) {
        List<UUID> old = jdbc.queryForList("SELECT question_id FROM assessment_questions WHERE assessment_id = ?",
                UUID.class, testId);
        jdbc.update("DELETE FROM assessment_questions WHERE assessment_id = ?", testId);
        for (UUID id : old) {
            jdbc.update("DELETE FROM questions WHERE id = ? AND owner_org_id = ?", id, orgId);
        }
        Timestamp at = Timestamp.from(now);
        for (int position = 0; position < questions.size(); position++) {
            NewQuestion q = questions.get(position);
            UUID id = UUID.randomUUID();
            jdbc.update("""
                    INSERT INTO questions (id, slug, owner_org_id, skill_id, kind, purpose, label, difficulty, points,
                                           prompt_md, answer_key_json, created_at, updated_at)
                    VALUES (?, NULL, ?, ?, 'MCQ', 'ASSESSMENT', NULL, 'MEDIUM', ?, ?,
                            jsonb_build_object('option', ?::text), ?, ?)
                    """, id, orgId, skillId, q.points(), q.prompt(), q.correctKey(), at, at);
            for (int o = 0; o < q.options().size(); o++) {
                jdbc.update("INSERT INTO question_options (question_id, option_key, label, position) VALUES (?, ?, ?, ?)",
                        id, optionKey(o), q.options().get(o), o);
            }
            jdbc.update("INSERT INTO assessment_questions (assessment_id, question_id, position, points)"
                    + " VALUES (?, ?, ?, ?)", testId, id, position, q.points());
        }
    }

    /** The questions with their answer keys, for the owning organization only. */
    public List<CompanyQuestionView> questionsWithKeys(UUID testId) {
        Map<UUID, List<OptionView>> options = new HashMap<>();
        jdbc.query("""
                SELECT o.question_id, o.option_key, o.label
                FROM question_options o JOIN assessment_questions aq ON aq.question_id = o.question_id
                WHERE aq.assessment_id = ?
                ORDER BY o.question_id, o.position
                """, rs -> {
            options.computeIfAbsent(rs.getObject("question_id", UUID.class), k -> new ArrayList<>())
                    .add(new OptionView(rs.getString("option_key"), rs.getString("label")));
        }, testId);
        return jdbc.query("""
                SELECT q.id, aq.position, q.prompt_md, aq.points, q.answer_key_json ->> 'option' AS correct_option
                FROM assessment_questions aq JOIN questions q ON q.id = aq.question_id
                WHERE aq.assessment_id = ?
                ORDER BY aq.position
                """, (rs, i) -> new CompanyQuestionView(rs.getObject("id", UUID.class), rs.getInt("position"),
                rs.getString("prompt_md"), rs.getInt("points"),
                options.getOrDefault(rs.getObject("id", UUID.class), List.of()), rs.getString("correct_option")),
                testId);
    }

    public static String optionKey(int index) {
        return String.valueOf((char) ('a' + index));
    }

    // ---- Invitations ------------------------------------------------------------------------------------------

    public Optional<UUID> invitationId(UUID testId, UUID studentId) {
        return jdbc.query("SELECT id FROM assessment_invitations WHERE assessment_id = ? AND student_id = ?",
                (rs, i) -> rs.getObject(1, UUID.class), testId, studentId).stream().findFirst();
    }

    public void insertInvitation(UUID id, UUID testId, UUID studentId, UUID applicationId, UUID invitedBy,
                                 Instant expiresAt, Instant now) {
        jdbc.update("""
                INSERT INTO assessment_invitations (id, assessment_id, student_id, application_id, invited_by, status,
                                                    expires_at, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, 'INVITED', ?, ?, ?)
                """, id, testId, studentId, applicationId, invitedBy, Timestamp.from(expiresAt), Timestamp.from(now),
                Timestamp.from(now));
    }

    /** The student's invitation to a test, locked until the transaction ends. */
    public Optional<InvitationRow> lockInvitation(UUID testId, UUID studentId) {
        return jdbc.query("""
                SELECT id, assessment_id, student_id, application_id, status, expires_at
                FROM assessment_invitations WHERE assessment_id = ? AND student_id = ? FOR UPDATE
                """, (rs, i) -> new InvitationRow(rs.getObject("id", UUID.class),
                rs.getObject("assessment_id", UUID.class), rs.getObject("student_id", UUID.class),
                rs.getObject("application_id", UUID.class), rs.getString("status"), instant(rs, "expires_at")),
                testId, studentId).stream().findFirst();
    }

    public Optional<InvitationRow> findInvitationById(UUID invitationId) {
        return jdbc.query("""
                SELECT id, assessment_id, student_id, application_id, status, expires_at
                FROM assessment_invitations WHERE id = ?
                """, (rs, i) -> new InvitationRow(rs.getObject("id", UUID.class),
                rs.getObject("assessment_id", UUID.class), rs.getObject("student_id", UUID.class),
                rs.getObject("application_id", UUID.class), rs.getString("status"), instant(rs, "expires_at")),
                invitationId).stream().findFirst();
    }

    public boolean isInvited(UUID testId, UUID studentId) {
        Boolean exists = jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM assessment_invitations WHERE assessment_id = ? AND student_id = ?)
                """, Boolean.class, testId, studentId);
        return Boolean.TRUE.equals(exists);
    }

    public void setInvitationStatus(UUID invitationId, String status, Instant now) {
        jdbc.update("UPDATE assessment_invitations SET status = ?, updated_at = ? WHERE id = ?", status,
                Timestamp.from(now), invitationId);
    }

    /** Inserts the one attempt of an invitation. */
    public void insertInvitedAttempt(UUID id, UUID testId, UUID studentId, UUID invitationId, Instant startedAt,
                                     Instant deadlineAt) {
        jdbc.update("""
                INSERT INTO attempts (id, assessment_id, student_id, invitation_id, status, started_at, deadline_at)
                VALUES (?, ?, ?, ?, 'IN_PROGRESS', ?, ?)
                """, id, testId, studentId, invitationId, Timestamp.from(startedAt), Timestamp.from(deadlineAt));
    }

    public Optional<UUID> attemptOf(UUID invitationId) {
        return jdbc.query("SELECT id FROM attempts WHERE invitation_id = ?", (rs, i) -> rs.getObject(1, UUID.class),
                invitationId).stream().findFirst();
    }

    // ---- Results ----------------------------------------------------------------------------------------------

    public List<CompanyResult> results(UUID testId, Instant now) {
        return jdbc.query(RESULT_SELECT + " WHERE i.assessment_id = ? ORDER BY i.created_at DESC, i.id",
                (rs, i) -> result(rs, now), testId);
    }

    /** Every invitation of one application, across the organization's tests. */
    public List<CompanyResult> resultsOfApplication(UUID orgId, UUID applicationId, Instant now) {
        return jdbc.query(RESULT_SELECT + """
                 WHERE a.owner_org_id = ? AND i.application_id = ? ORDER BY i.created_at DESC, i.id
                """, (rs, i) -> result(rs, now), orgId, applicationId);
    }

    public List<StudentInvitation> invitationsOf(UUID studentId, Instant now) {
        return jdbc.query("""
                SELECT i.id, a.id AS assessment_id, i.application_id, a.title, s.slug AS skill_slug, s.name AS skill_name,
                       o.name AS organization_name, j.title AS job_title, a.duration_seconds, a.pass_percent,
                       (SELECT count(*) FROM assessment_questions aq WHERE aq.assessment_id = a.id) AS question_count,
                       i.status, i.created_at, i.expires_at, t.id AS attempt_id, t.status AS attempt_status, t.outcome,
                       t.percent
                FROM assessment_invitations i
                JOIN assessments a ON a.id = i.assessment_id
                JOIN organizations o ON o.id = a.owner_org_id
                LEFT JOIN skills s ON s.id = a.skill_id
                LEFT JOIN applications ap ON ap.id = i.application_id
                LEFT JOIN jobs j ON j.id = ap.job_id
                LEFT JOIN attempts t ON t.invitation_id = i.id
                WHERE i.student_id = ?
                ORDER BY i.created_at DESC, i.id
                """, (rs, i) -> new StudentInvitation(rs.getObject("id", UUID.class),
                rs.getObject("assessment_id", UUID.class), rs.getObject("application_id", UUID.class),
                rs.getString("title"), skill(rs),
                rs.getString("organization_name"), rs.getString("job_title"), rs.getInt("duration_seconds"),
                rs.getInt("pass_percent"), rs.getInt("question_count"),
                displayStatus(rs.getString("status"), instant(rs, "expires_at"), now), instant(rs, "created_at"),
                instant(rs, "expires_at"), rs.getObject("attempt_id", UUID.class), rs.getString("attempt_status"),
                rs.getString("outcome"), rs.getBigDecimal("percent")), studentId);
    }

    /** An unstarted invitation past its expiry is shown as EXPIRED before anyone touches it. */
    static String displayStatus(String status, Instant expiresAt, Instant now) {
        if ("INVITED".equals(status) && expiresAt != null && !now.isBefore(expiresAt)) {
            return "EXPIRED";
        }
        return status;
    }

    private static CompanyResult result(ResultSet rs, Instant now) throws SQLException {
        return new CompanyResult(rs.getObject("invitation_id", UUID.class), rs.getObject("assessment_id", UUID.class),
                rs.getString("assessment_title"), rs.getObject("application_id", UUID.class),
                rs.getObject("student_id", UUID.class), rs.getString("display_name"),
                displayStatus(rs.getString("invitation_status"), instant(rs, "expires_at"), now),
                instant(rs, "created_at"), instant(rs, "expires_at"), rs.getObject("attempt_id", UUID.class),
                rs.getString("attempt_status"), instant(rs, "started_at"), instant(rs, "ended_at"),
                rs.getString("ended_by"), rs.getString("outcome"), rs.getBigDecimal("earned"),
                (Integer) rs.getObject("possible"), rs.getBigDecimal("percent"), rs.getInt("pass_percent"));
    }

    private static SkillRef skill(ResultSet rs) throws SQLException {
        String slug = rs.getString("skill_slug");
        return slug == null ? null : new SkillRef(slug, rs.getString("skill_name"));
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }
}
