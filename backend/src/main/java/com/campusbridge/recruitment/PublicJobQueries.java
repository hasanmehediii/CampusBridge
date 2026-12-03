package com.campusbridge.recruitment;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Read-only SQL for student-visible jobs: PUBLISHED, before the deadline, and owned by an APPROVED organization.
 * Reads the organization name and status alongside the job so visibility is one indexed query.
 */
@Repository
class PublicJobQueries {

    /** Upper bound on candidates before in-memory match filtering; the demo target is about 30 jobs. */
    static final int MAX_CANDIDATES = 500;

    record VisibleJob(UUID jobId, String organizationName, String organizationWebsite) {
    }

    record Criteria(String text, List<String> skillSlugs, EmploymentType type, WorkMode mode, ExperienceLevel level,
                    String location, UUID organizationId) {
    }

    private static final String VISIBLE = """
            FROM jobs j JOIN organizations o ON o.id = j.org_id
            WHERE j.status = 'PUBLISHED' AND o.status = 'APPROVED' AND j.deadline > :now
            """;

    private final NamedParameterJdbcTemplate jdbc;

    PublicJobQueries(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Visible jobs matching the filters, newest first, at most {@link #MAX_CANDIDATES}. */
    List<VisibleJob> search(Criteria c, Instant now) {
        StringBuilder sql = new StringBuilder("SELECT j.id, o.name, o.website ").append(VISIBLE);
        MapSqlParameterSource params = new MapSqlParameterSource("now", Timestamp.from(now));
        if (c.text() != null) {
            sql.append(" AND (j.title ILIKE :text ESCAPE '\\' OR j.description ILIKE :text ESCAPE '\\'"
                    + " OR o.name ILIKE :text ESCAPE '\\')");
            params.addValue("text", "%" + escapeLike(c.text()) + "%");
        }
        if (c.location() != null) {
            sql.append(" AND j.location ILIKE :location ESCAPE '\\'");
            params.addValue("location", "%" + escapeLike(c.location()) + "%");
        }
        if (c.type() != null) {
            sql.append(" AND j.employment_type = :type");
            params.addValue("type", c.type().name());
        }
        if (c.mode() != null) {
            sql.append(" AND j.work_mode = :mode");
            params.addValue("mode", c.mode().name());
        }
        if (c.level() != null) {
            sql.append(" AND j.experience_level = :level");
            params.addValue("level", c.level().name());
        }
        if (c.organizationId() != null) {
            sql.append(" AND j.org_id = :org");
            params.addValue("org", c.organizationId());
        }
        if (!c.skillSlugs().isEmpty()) {
            // Every selected skill must be listed on the job.
            sql.append("""
                     AND (SELECT count(DISTINCT s.slug) FROM job_skills js JOIN skills s ON s.id = js.skill_id
                          WHERE js.job_id = j.id AND s.slug IN (:skills)) = :skillCount
                    """);
            params.addValue("skills", c.skillSlugs());
            params.addValue("skillCount", c.skillSlugs().size());
        }
        sql.append(" ORDER BY j.published_at DESC, j.id LIMIT ").append(MAX_CANDIDATES);
        return new ArrayList<>(jdbc.query(sql.toString(), params, (rs, i) -> new VisibleJob(
                rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("website"))));
    }

    Optional<VisibleJob> findVisible(UUID jobId, Instant now) {
        return jdbc.query("SELECT j.id, o.name, o.website " + VISIBLE + " AND j.id = :id",
                new MapSqlParameterSource("now", Timestamp.from(now)).addValue("id", jobId),
                (rs, i) -> new VisibleJob(rs.getObject("id", UUID.class), rs.getString("name"),
                        rs.getString("website"))).stream().findFirst();
    }

    /** Organization name for the requirement snapshot. */
    Optional<String> organizationName(UUID orgId) {
        return jdbc.queryForList("SELECT name FROM organizations WHERE id = :id",
                new MapSqlParameterSource("id", orgId), String.class).stream().findFirst();
    }

    static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
