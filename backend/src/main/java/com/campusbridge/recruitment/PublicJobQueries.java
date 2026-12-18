package com.campusbridge.recruitment;

import com.campusbridge.recruitment.JobService.SearchRequest;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.SqlArrayValue;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static com.campusbridge.matching.MatchCalculator.CONTRIBUTION_SCALE;
import static com.campusbridge.matching.MatchCalculator.PREFERRED_WEIGHT;
import static com.campusbridge.matching.MatchCalculator.REQUIRED_WEIGHT;

/**
 * Read-only SQL for student-visible jobs: PUBLISHED, before the deadline, and owned by an APPROVED organization.
 * Reads the organization name and status alongside the job so visibility is one indexed query.
 */
@Repository
class PublicJobQueries {

    record VisibleJob(UUID jobId, String organizationName, String organizationWebsite, Integer matchScore) {
    }

    record SearchPage(List<VisibleJob> jobs, long total) {
    }

    private static final String VISIBLE = """
            FROM jobs j JOIN organizations o ON o.id = j.org_id
            WHERE j.status = 'PUBLISHED' AND o.status = 'APPROVED' AND j.deadline > :now
            """;

    // Use the same per-requirement precision, weights and final rounding as MatchCalculator.
    private static final String MATCH_SCORE = """
            (SELECT round(100 * sum(round(least(coalesce(v.level, 0), js.min_level)::numeric / js.min_level,
                                          :contributionScale) * weights.weight) / sum(weights.weight))::integer
             FROM job_skills js
             LEFT JOIN verified_skills v ON v.skill_id = js.skill_id
             CROSS JOIN LATERAL (SELECT CASE WHEN js.required THEN :requiredWeight ELSE :preferredWeight END
                                 AS weight) weights
             WHERE js.job_id = j.id)
            """;

    private final NamedParameterJdbcTemplate jdbc;

    PublicJobQueries(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Sort and count all eligible jobs in PostgreSQL, then return only the requested page. */
    SearchPage search(SearchRequest c, Instant now, Map<UUID, Integer> verifiedLevels) {
        StringBuilder sql = new StringBuilder("WITH ");
        MapSqlParameterSource params = new MapSqlParameterSource("now", Timestamp.from(now))
                .addValue("size", c.size()).addValue("offset", (long) c.page() * c.size());
        String matchScore = "NULL::integer";
        if (verifiedLevels != null) {
            sql.append("verified_skills AS (SELECT * FROM unnest(:skillIds, :skillLevels) AS v(skill_id, level)), ");
            var levels = List.copyOf(verifiedLevels.entrySet());
            params.addValue("skillIds", new SqlArrayValue("uuid", levels.stream().map(Map.Entry::getKey).toArray()))
                    .addValue("skillLevels", new SqlArrayValue("integer", levels.stream().map(Map.Entry::getValue).toArray()))
                    .addValue("contributionScale", CONTRIBUTION_SCALE)
                    .addValue("requiredWeight", REQUIRED_WEIGHT)
                    .addValue("preferredWeight", PREFERRED_WEIGHT);
            matchScore = MATCH_SCORE;
        }
        sql.append("candidates AS (SELECT j.id, o.name, o.website, j.published_at, j.deadline, ")
                .append(matchScore).append(" AS match_score ").append(VISIBLE);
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
        if (!c.skills().isEmpty()) {
            // Every selected skill must be listed on the job.
            sql.append("""
                     AND (SELECT count(DISTINCT s.slug) FROM job_skills js JOIN skills s ON s.id = js.skill_id
                          WHERE js.job_id = j.id AND s.slug IN (:skills)) = :skillCount
                    """);
            params.addValue("skills", c.skills());
            params.addValue("skillCount", c.skills().size());
        }
        sql.append("), eligible AS (SELECT * FROM candidates");
        if (c.minMatch() != null) {
            sql.append(" WHERE match_score >= :minMatch");
            params.addValue("minMatch", c.minMatch());
        }
        String orderBy = switch (c.sort()) {
            case RECENT -> "published_at DESC, id";
            case DEADLINE -> "deadline, published_at DESC, id";
            case MATCH -> "match_score DESC NULLS LAST, published_at DESC, id";
        };
        sql.append("""
                )
                SELECT page.*, totals.total
                FROM (SELECT count(*) AS total FROM eligible) totals
                LEFT JOIN (
                    SELECT * FROM eligible ORDER BY %1$s LIMIT :size OFFSET :offset
                ) page ON TRUE
                ORDER BY %1$s
                """.formatted(orderBy));
        return jdbc.query(sql.toString(), params, rs -> {
            rs.next(); // The total is returned even when the page is empty.
            long total = rs.getLong("total");
            List<VisibleJob> hits = new ArrayList<>();
            do {
                UUID id = rs.getObject("id", UUID.class);
                if (id != null) {
                    hits.add(new VisibleJob(id, rs.getString("name"), rs.getString("website"),
                            rs.getObject("match_score", Integer.class)));
                }
            } while (rs.next());
            return new SearchPage(List.copyOf(hits), total);
        });
    }

    Optional<VisibleJob> findVisible(UUID jobId, Instant now) {
        return jdbc.query("SELECT j.id, o.name, o.website " + VISIBLE + " AND j.id = :id",
                new MapSqlParameterSource("now", Timestamp.from(now)).addValue("id", jobId),
                (rs, i) -> new VisibleJob(rs.getObject("id", UUID.class), rs.getString("name"),
                        rs.getString("website"), null)).stream().findFirst();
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
