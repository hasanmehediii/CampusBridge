package com.campusbridge.learning;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.List;
import java.util.UUID;

/**
 * The platform skill catalog: one skill per learning track. Seeded on every startup (not only in demo mode),
 * because profiles, matching and jobs reference skills by id. Upserts by slug, so ids stay stable and the
 * seed is idempotent. Runs before the demo seed runners.
 */
@Component
@Order(0)
public class SkillCatalog implements ApplicationRunner {

    /** A catalog entry. The list order is also the display order of tracks. */
    public record CatalogSkill(String slug, String name, String category) {
    }

    /** The seven tracks from docs/ARCHITECTURE.md. Slugs agreed with matching; track slug equals skill slug. */
    public static final List<CatalogSkill> SKILLS = List.of(
            new CatalogSkill("programming-fundamentals", "Programming Fundamentals", "Programming"),
            new CatalogSkill("dsa", "Data Structures and Algorithms", "Computer Science"),
            new CatalogSkill("sql", "SQL and Databases", "Databases"),
            new CatalogSkill("networking", "Computer Networking", "Systems"),
            new CatalogSkill("operating-systems", "Operating Systems", "Systems"),
            new CatalogSkill("ai-ml", "AI and Machine Learning Theory", "AI and ML"),
            new CatalogSkill("backend-design", "Backend Design and Logic", "Backend"));

    private static final Logger log = LoggerFactory.getLogger(SkillCatalog.class);

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public SkillCatalog(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        int added = ensureSeeded();
        log.info("Skill catalog ready: {} skills, {} added", SKILLS.size(), added);
    }

    /** Inserts missing skills and refreshes names and categories. Returns how many were added. */
    @Transactional
    public int ensureSeeded() {
        renameLegacySlug("ai-ml-theory", "ai-ml");
        int added = 0;
        Timestamp now = Timestamp.from(clock.instant());
        for (CatalogSkill skill : SKILLS) {
            Boolean inserted = jdbc.queryForObject("""
                    INSERT INTO skills (id, slug, name, category, created_at) VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category
                    RETURNING (xmax = 0)
                    """, Boolean.class, UUID.randomUUID(), skill.slug(), skill.name(), skill.category(), now);
            if (Boolean.TRUE.equals(inserted)) {
                added++;
            }
        }
        return added;
    }

    /**
     * An early build seeded {@code ai-ml-theory}; the agreed slug is {@code ai-ml}. Renames it in place so its id and
     * references stay, or removes it when {@code ai-ml} already exists and nothing references the old row.
     */
    private void renameLegacySlug(String legacy, String current) {
        int renamed = jdbc.update("""
                UPDATE skills SET slug = ? WHERE slug = ?
                  AND NOT EXISTS (SELECT 1 FROM skills WHERE slug = ?)
                """, current, legacy, current);
        if (renamed == 0) {
            jdbc.update("""
                    DELETE FROM skills s WHERE s.slug = ?
                      AND NOT EXISTS (SELECT 1 FROM student_skills x WHERE x.skill_id = s.id)
                      AND NOT EXISTS (SELECT 1 FROM tracks x WHERE x.skill_id = s.id)
                      AND NOT EXISTS (SELECT 1 FROM questions x WHERE x.skill_id = s.id)
                      AND NOT EXISTS (SELECT 1 FROM job_skills x WHERE x.skill_id = s.id)
                    """, legacy);
        }
    }

    /** Display position of a track for this skill; unknown skills sort after the catalog. */
    public static int positionOf(String skillSlug) {
        for (int i = 0; i < SKILLS.size(); i++) {
            if (SKILLS.get(i).slug().equals(skillSlug)) {
                return i;
            }
        }
        return SKILLS.size();
    }
}
