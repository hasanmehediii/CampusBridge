package com.campusbridge.learning;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Read-only access to the skill catalog ({@code skills}, created in V1). The learning module owns the catalog
 * seed; recruitment and matching only read it through this service.
 */
@Service
public class SkillCatalogService {

    public record Skill(UUID id, String slug, String name, String category) {
    }

    private final JdbcTemplate jdbc;

    public SkillCatalogService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<Skill> all() {
        return jdbc.query("SELECT id, slug, name, category FROM skills ORDER BY category, name",
                (rs, i) -> new Skill(rs.getObject("id", UUID.class), rs.getString("slug"), rs.getString("name"),
                        rs.getString("category")));
    }

    /** The skills with these ids. Unknown ids are absent from the result. */
    @Transactional(readOnly = true)
    public Map<UUID, Skill> byIds(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return jdbc.query("SELECT id, slug, name, category FROM skills WHERE id = ANY (?)",
                        (rs, i) -> new Skill(rs.getObject("id", UUID.class), rs.getString("slug"),
                                rs.getString("name"), rs.getString("category")),
                        (Object) ids.toArray(new UUID[0])).stream()
                .collect(Collectors.toMap(Skill::id, Function.identity()));
    }
}
