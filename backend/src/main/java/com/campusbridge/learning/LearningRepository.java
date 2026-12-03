package com.campusbridge.learning;

import com.campusbridge.learning.dto.LearningDtos.SkillRef;
import com.campusbridge.learning.dto.LearningDtos.SkillResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Read and progress queries for published learning content. Only published tracks and published lessons are
 * visible. A {@code null} student id means "no progress" (non-student roles); it never matches a row.
 */
@Repository
public class LearningRepository {

    /** A track row with lesson counts for one student. */
    public record TrackRow(UUID id, String slug, String title, String summary, SkillRef skill, int lessonCount,
                           int completedLessonCount) {
    }

    /** A lesson in track order, with its module and the student's completion time. */
    public record LessonRow(UUID id, String slug, String title, int minutes, int position, UUID moduleId,
                            String moduleTitle, int modulePosition, Instant completedAt) {
    }

    /** A published lesson with its body and parents. */
    public record LessonContentRow(UUID id, String slug, String title, int minutes, String bodyMarkdown,
                                   UUID trackId, String trackTitle, UUID moduleId, String moduleTitle,
                                   Instant completedAt) {
    }

    public record ModuleRow(UUID id, String title, int position) {
    }

    private static final String PUBLISHED_LESSON_COUNTS = """
            (SELECT count(*) FROM lessons l JOIN modules m ON m.id = l.module_id
              WHERE m.track_id = t.id AND l.published) AS lesson_count,
            (SELECT count(*) FROM lessons l JOIN modules m ON m.id = l.module_id
              JOIN lesson_progress p ON p.lesson_id = l.id
              WHERE m.track_id = t.id AND l.published AND p.student_id = ?::uuid
                AND p.completed_at IS NOT NULL) AS completed_count
            """;

    private static final RowMapper<TrackRow> TRACK = (rs, i) -> new TrackRow(rs.getObject("id", UUID.class),
            rs.getString("slug"), rs.getString("title"), rs.getString("summary"),
            new SkillRef(rs.getString("skill_slug"), rs.getString("skill_name")), rs.getInt("lesson_count"),
            rs.getInt("completed_count"));

    private final JdbcTemplate jdbc;

    public LearningRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<SkillResponse> findAllSkills() {
        return jdbc.query("SELECT id, slug, name, category FROM skills ORDER BY category, name",
                (rs, i) -> new SkillResponse(rs.getObject("id", UUID.class), rs.getString("slug"),
                        rs.getString("name"), rs.getString("category")));
    }

    public long countPublishedTracks() {
        Long count = jdbc.queryForObject("SELECT count(*) FROM tracks WHERE published", Long.class);
        return count == null ? 0 : count;
    }

    public List<TrackRow> findPublishedTracks(UUID studentId, int limit, long offset) {
        return jdbc.query("""
                SELECT t.id, t.slug, t.title, t.summary, s.slug AS skill_slug, s.name AS skill_name,
                """ + PUBLISHED_LESSON_COUNTS + """
                FROM tracks t JOIN skills s ON s.id = t.skill_id
                WHERE t.published
                ORDER BY t.position, t.title, t.id
                LIMIT ? OFFSET ?
                """, TRACK, idOrNull(studentId), limit, offset);
    }

    public Optional<TrackRow> findPublishedTrack(UUID trackId, UUID studentId) {
        return jdbc.query("""
                SELECT t.id, t.slug, t.title, t.summary, s.slug AS skill_slug, s.name AS skill_name,
                """ + PUBLISHED_LESSON_COUNTS + """
                FROM tracks t JOIN skills s ON s.id = t.skill_id
                WHERE t.published AND t.id = ?
                """, TRACK, idOrNull(studentId), trackId).stream().findFirst();
    }

    /** Modules of a track in order, including modules whose lessons are all unpublished. */
    public List<ModuleRow> findModules(UUID trackId) {
        return jdbc.query("SELECT id, title, position FROM modules WHERE track_id = ? ORDER BY position",
                (rs, i) -> new ModuleRow(rs.getObject("id", UUID.class), rs.getString("title"),
                        rs.getInt("position")), trackId);
    }

    /** Published lessons of a track in reading order: module position, then lesson position. */
    public List<LessonRow> findPublishedLessons(UUID trackId, UUID studentId) {
        return jdbc.query("""
                SELECT l.id, l.slug, l.title, l.minutes, l.position, m.id AS module_id, m.title AS module_title,
                       m.position AS module_position, p.completed_at
                FROM lessons l
                JOIN modules m ON m.id = l.module_id
                LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.student_id = ?::uuid
                WHERE m.track_id = ? AND l.published
                ORDER BY m.position, l.position, l.id
                """, (rs, i) -> new LessonRow(rs.getObject("id", UUID.class), rs.getString("slug"),
                rs.getString("title"), rs.getInt("minutes"), rs.getInt("position"),
                rs.getObject("module_id", UUID.class), rs.getString("module_title"), rs.getInt("module_position"),
                instant(rs.getTimestamp("completed_at"))), idOrNull(studentId), trackId);
    }

    /** A lesson that is published and belongs to a published track. */
    public Optional<LessonContentRow> findPublishedLesson(UUID lessonId, UUID studentId) {
        return jdbc.query("""
                SELECT l.id, l.slug, l.title, l.minutes, l.body_md, t.id AS track_id, t.title AS track_title,
                       m.id AS module_id, m.title AS module_title, p.completed_at
                FROM lessons l
                JOIN modules m ON m.id = l.module_id
                JOIN tracks t ON t.id = m.track_id
                LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.student_id = ?::uuid
                WHERE l.id = ? AND l.published AND t.published
                """, (rs, i) -> new LessonContentRow(rs.getObject("id", UUID.class), rs.getString("slug"),
                rs.getString("title"), rs.getInt("minutes"), rs.getString("body_md"),
                rs.getObject("track_id", UUID.class), rs.getString("track_title"),
                rs.getObject("module_id", UUID.class), rs.getString("module_title"),
                instant(rs.getTimestamp("completed_at"))), idOrNull(studentId), lessonId).stream().findFirst();
    }

    /**
     * Saves progress and returns the stored completion time. Marking complete again keeps the first completion
     * time, so the call is idempotent; marking not complete clears it.
     */
    public Instant saveProgress(UUID studentId, UUID lessonId, boolean completed, Instant now) {
        Timestamp at = Timestamp.from(now);
        Timestamp stored = jdbc.queryForObject("""
                INSERT INTO lesson_progress (student_id, lesson_id, completed_at, updated_at) VALUES (?, ?, ?, ?)
                ON CONFLICT (student_id, lesson_id) DO UPDATE SET
                    completed_at = CASE WHEN EXCLUDED.completed_at IS NULL THEN NULL
                                        ELSE COALESCE(lesson_progress.completed_at, EXCLUDED.completed_at) END,
                    updated_at = EXCLUDED.updated_at
                RETURNING completed_at
                """, Timestamp.class, studentId, lessonId, completed ? at : null, at);
        return instant(stored);
    }

    private static String idOrNull(UUID id) {
        return id == null ? null : id.toString();
    }

    private static Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }
}
