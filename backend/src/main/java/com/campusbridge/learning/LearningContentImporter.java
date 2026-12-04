package com.campusbridge.learning;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.sql.Timestamp;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Imports learning fixtures ({@code demo/learning/*.yml}, format in {@code demo/README.md}) into the database.
 *
 * <ul>
 *   <li>Tracks, modules and lessons are upserted by slug (modules by track and position), so content edits
 *       apply on the next start and ids stay stable.</li>
 *   <li>Questions are insert-only by slug: once stored they never change, because attempts may already refer to
 *       them. To change a question, give it a new slug.</li>
 *   <li>Each file is imported in its own transaction. A file with an unknown skill, raw HTML or a malformed
 *       structure is rolled back and reported; the other files still load.</li>
 *   <li>A file has one platform assessment ({@code assessment}) or one per level ({@code assessments}). Each is
 *       insert-only by slug and published at once: its questions (purpose ASSESSMENT), points, duration and pass
 *       mark are frozen. To change a test, give it a new slug.</li>
 * </ul>
 */
@Component
public class LearningContentImporter {

    public static final String LOCATION = "classpath:demo/learning/*.yml";

    /** Totals of one import run. Questions count only newly inserted rows. */
    public record ImportResult(int files, int failedFiles, int tracks, int lessons, int newQuestions) {
    }

    private record FileResult(int lessons, int newQuestions) {
    }

    private record ReferenceCase(String input, String expected, boolean hidden) {
    }

    private static final Logger log = LoggerFactory.getLogger(LearningContentImporter.class);
    private static final Pattern HTML_TAG = Pattern.compile("<[A-Za-z!/]");
    private static final Set<String> DIFFICULTIES = Set.of("EASY", "MEDIUM", "HARD");

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Clock clock;

    public LearningContentImporter(JdbcTemplate jdbc, TransactionTemplate tx, Clock clock) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.clock = clock;
    }

    public ImportResult importAll() {
        Resource[] resources;
        try {
            resources = new PathMatchingResourcePatternResolver().getResources(LOCATION);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot list learning content", e);
        }
        Arrays.sort(resources, Comparator.comparing(r -> String.valueOf(r.getFilename())));

        int failed = 0;
        int tracks = 0;
        int lessons = 0;
        int questions = 0;
        for (Resource resource : resources) {
            String file = String.valueOf(resource.getFilename());
            try {
                Map<String, Object> fixture = parse(resource, file);
                FileResult result = tx.execute(status -> importFile(fixture, file));
                tracks++;
                lessons += result.lessons();
                questions += result.newQuestions();
            } catch (ContentException | UncheckedIOException e) {
                failed++;
                log.error("Learning content {} was not imported: {}", file, e.getMessage());
            }
        }
        return new ImportResult(resources.length, failed, tracks, lessons, questions);
    }

    private static Map<String, Object> parse(Resource resource, String file) {
        try (InputStream in = resource.getInputStream()) {
            return map(new Yaml(new SafeConstructor(new LoaderOptions())).load(in), file);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot read " + file, e);
        } catch (RuntimeException e) {
            if (e instanceof ContentException) {
                throw e;
            }
            throw new ContentException(file + " is not valid YAML");
        }
    }

    private FileResult importFile(Map<String, Object> fixture, String file) {
        Timestamp now = Timestamp.from(clock.instant());
        Map<String, Object> track = map(fixture.get("track"), file + " track");
        String skillSlug = text(track, "skill", file);
        UUID skillId = jdbc.query("SELECT id FROM skills WHERE slug = ?",
                rs -> rs.next() ? rs.getObject(1, UUID.class) : null, skillSlug);
        if (skillId == null) {
            throw new ContentException(file + " uses unknown skill " + skillSlug);
        }

        UUID trackId = jdbc.queryForObject("""
                INSERT INTO tracks (id, skill_id, slug, title, summary, position, published, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, true, ?, ?)
                ON CONFLICT (slug) DO UPDATE SET skill_id = EXCLUDED.skill_id, title = EXCLUDED.title,
                    summary = EXCLUDED.summary, position = EXCLUDED.position, published = true,
                    updated_at = EXCLUDED.updated_at
                RETURNING id
                """, UUID.class, UUID.randomUUID(), skillId, text(track, "slug", file), text(track, "title", file),
                text(track, "summary", file).strip(), SkillCatalog.positionOf(skillSlug), now, now);

        List<Map<String, Object>> modules = list(track.get("modules"), file + " modules");
        int lessonCount = 0;
        for (int m = 0; m < modules.size(); m++) {
            Map<String, Object> module = modules.get(m);
            String where = file + " module " + (m + 1);
            UUID moduleId = jdbc.queryForObject("""
                    INSERT INTO modules (id, track_id, title, position, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT (track_id, position) DO UPDATE SET title = EXCLUDED.title,
                        updated_at = EXCLUDED.updated_at
                    RETURNING id
                    """, UUID.class, UUID.randomUUID(), trackId, text(module, "title", where), m, now, now);
            List<Map<String, Object>> lessons = list(module.get("lessons"), where + " lessons");
            for (int l = 0; l < lessons.size(); l++) {
                importLesson(lessons.get(l), moduleId, l, now, where);
                lessonCount++;
            }
        }
        // Modules dropped from the file disappear once they hold no lessons.
        jdbc.update("""
                DELETE FROM modules m WHERE m.track_id = ? AND m.position >= ?
                  AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.module_id = m.id)
                """, trackId, modules.size());

        int newQuestions = 0;
        for (Map<String, Object> question : list(fixture.get("practice"), file + " practice")) {
            newQuestions += importQuestion(question, skillId, "PRACTICE", now, file) ? 1 : 0;
        }
        for (Map<String, Object> assessment : assessments(fixture, file)) {
            List<Map<String, Object>> testQuestions = list(assessment.get("questions"), file + " assessment questions");
            for (Map<String, Object> question : testQuestions) {
                newQuestions += importQuestion(question, skillId, "ASSESSMENT", now, file) ? 1 : 0;
            }
            importAssessment(assessment, testQuestions, skillId, now, file);
        }
        return new FileResult(lessonCount, newQuestions);
    }

    /**
     * The file's platform tests: either one {@code assessment} or an {@code assessments} list (one test per level),
     * never both, and at most one test per level.
     */
    static List<Map<String, Object>> assessments(Map<String, Object> fixture, String file) {
        boolean single = fixture.containsKey("assessment");
        boolean many = fixture.containsKey("assessments");
        if (single == many) {
            throw new ContentException(file + " needs either assessment or assessments");
        }
        List<Map<String, Object>> result = single
                ? List.of(map(fixture.get("assessment"), file + " assessment"))
                : list(fixture.get("assessments"), file + " assessments");
        if (result.isEmpty()) {
            throw new ContentException(file + " needs at least one assessment");
        }
        Set<Object> levels = new HashSet<>();
        for (Map<String, Object> assessment : result) {
            if (!levels.add(assessment.get("level"))) {
                throw new ContentException(file + " has two assessments with level " + assessment.get("level"));
            }
        }
        return result;
    }

    /** Inserts the published platform test once. An existing test with this slug is never changed. */
    private void importAssessment(Map<String, Object> assessment, List<Map<String, Object>> questions, UUID skillId,
                                  Timestamp now, String file) {
        String slug = text(assessment, "slug", file + " assessment");
        String where = file + " assessment " + slug;
        int level = integer(assessment, "level", where);
        if (level < 1 || level > 3) {
            throw new ContentException(where + " level must be between 1 and 3");
        }
        if (questions.isEmpty()) {
            throw new ContentException(where + " needs at least one question");
        }
        String description = optionalText(assessment, "description");
        UUID id = UUID.randomUUID();
        List<UUID> inserted = jdbc.queryForList("""
                INSERT INTO assessments (id, slug, type, owner_org_id, skill_id, level, title, description_md,
                                         duration_seconds, pass_percent, status, published_at, created_by,
                                         created_at, updated_at)
                VALUES (?, ?, 'PLATFORM', NULL, ?, ?, ?, ?, ?, ?, 'PUBLISHED', ?, NULL, ?, ?)
                ON CONFLICT (slug) WHERE slug IS NOT NULL DO NOTHING
                RETURNING id
                """, UUID.class, id, slug, skillId, level, text(assessment, "title", where),
                description == null ? "" : description, integer(assessment, "durationSeconds", where),
                integer(assessment, "passPercent", where), now, now, now);
        if (inserted.isEmpty()) {
            return;
        }
        for (int i = 0; i < questions.size(); i++) {
            String questionSlug = text(questions.get(i), "slug", where + " question");
            int linked = jdbc.update("""
                    INSERT INTO assessment_questions (assessment_id, question_id, position, points)
                    SELECT ?, q.id, ?, q.points FROM questions q
                    WHERE q.slug = ? AND q.purpose = 'ASSESSMENT' AND q.owner_org_id IS NULL AND q.skill_id = ?
                    """, id, i, questionSlug, skillId);
            if (linked != 1) {
                throw new ContentException(where + " question " + questionSlug
                        + " is not an assessment question of this skill");
            }
        }
    }

    private void importLesson(Map<String, Object> lesson, UUID moduleId, int position, Timestamp now, String where) {
        String slug = text(lesson, "slug", where);
        String body = text(lesson, "body", where + " lesson " + slug);
        if (HTML_TAG.matcher(body).find()) {
            throw new ContentException(where + " lesson " + slug + " contains raw HTML");
        }
        jdbc.update("""
                INSERT INTO lessons (id, module_id, slug, title, minutes, body_md, position, published, created_at,
                                     updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, true, ?, ?)
                ON CONFLICT (slug) DO UPDATE SET module_id = EXCLUDED.module_id, title = EXCLUDED.title,
                    minutes = EXCLUDED.minutes, body_md = EXCLUDED.body_md, position = EXCLUDED.position,
                    published = true, updated_at = EXCLUDED.updated_at
                """, UUID.randomUUID(), moduleId, slug, text(lesson, "title", where), integer(lesson, "minutes", where),
                body, position, now, now);
    }

    /** Returns true when the question was new. Existing questions are never changed. */
    private boolean importQuestion(Map<String, Object> q, UUID skillId, String purpose, Timestamp now, String file) {
        String slug = text(q, "slug", file + " question");
        String where = file + " question " + slug;
        String kind = text(q, "kind", where);
        String difficulty = text(q, "difficulty", where);
        if (!DIFFICULTIES.contains(difficulty)) {
            throw new ContentException(where + " has unknown difficulty " + difficulty);
        }
        String answerKey = null;
        String language = null;
        List<Map<String, Object>> options = List.of();
        List<Map<String, Object>> cases = List.of();
        switch (kind) {
            case "MCQ" -> {
                options = list(q.get("options"), where + " options");
                String answer = text(q, "answer", where);
                if (options.stream().noneMatch(o -> answer.equals(o.get("key")))) {
                    throw new ContentException(where + " answer is not one of its options");
                }
                answerKey = "{\"option\":\"" + jsonEscape(answer) + "\"}";
            }
            case "CODING" -> {
                language = text(q, "language", where);
                cases = list(q.get("cases"), where + " cases");
            }
            default -> throw new ContentException(where + " has unknown kind " + kind);
        }

        UUID id = UUID.randomUUID();
        List<UUID> inserted = jdbc.queryForList("""
                INSERT INTO questions (id, slug, owner_org_id, skill_id, kind, purpose, label, difficulty, points,
                                       prompt_md, explanation_md, answer_key_json, language, version, created_at,
                                       updated_at)
                VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?, 1, ?, ?)
                ON CONFLICT (slug) WHERE slug IS NOT NULL DO NOTHING
                RETURNING id
                """, UUID.class, id, slug, skillId, kind, purpose, optionalText(q, "label"), difficulty,
                integer(q, "points", where), text(q, "prompt", where), text(q, "explanation", where), answerKey,
                language, now, now);
        boolean created = !inserted.isEmpty();
        if (created) {
            importQuestionCases(id, options, cases, where);
        }
        if ("PRACTICE".equals(purpose) && "CODING".equals(kind) && q.containsKey("referenceSolution")) {
            String source = text(q, "referenceSolution", where);
            // Backfill without changing a question's ID or its stored grading cases.
            UUID referenceId = created ? id : jdbc.queryForList("""
                    SELECT id FROM questions WHERE slug = ? AND owner_org_id IS NULL
                      AND purpose = 'PRACTICE' AND kind = 'CODING' AND language = ?
                    """, UUID.class, slug, language).stream().findFirst().orElse(null);
            if (referenceId != null) {
                importCodingReference(referenceId, language, source, cases, where);
            }
        }
        return created;
    }

    private void importQuestionCases(UUID id, List<Map<String, Object>> options, List<Map<String, Object>> cases, String where) {
        for (int i = 0; i < options.size(); i++) {
            Map<String, Object> option = options.get(i);
            jdbc.update("INSERT INTO question_options (question_id, option_key, label, position) VALUES (?, ?, ?, ?)",
                    id, text(option, "key", where), text(option, "label", where), i);
        }
        for (int i = 0; i < cases.size(); i++) {
            Map<String, Object> c = cases.get(i);
            Object hidden = c.get("hidden");
            if (!(hidden instanceof Boolean)) {
                throw new ContentException(where + " case " + (i + 1) + " needs hidden: true or false");
            }
            jdbc.update("""
                    INSERT INTO coding_cases (id, question_id, position, input, expected, hidden, weight)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, UUID.randomUUID(), id, i, rawText(c, "input", where), text(c, "expected", where), hidden,
                    integer(c, "weight", where));
        }
    }

    private void importCodingReference(UUID id, String language, String source, List<Map<String, Object>> cases,
                                       String where) {
        List<ReferenceCase> fixture = cases.stream().map(c -> new ReferenceCase(rawText(c, "input", where),
                text(c, "expected", where), Boolean.TRUE.equals(c.get("hidden")))).toList();
        List<ReferenceCase> stored = jdbc.query("""
                SELECT input, expected, hidden FROM coding_cases WHERE question_id = ? ORDER BY position
                """, (rs, i) -> new ReferenceCase(rs.getString("input"), rs.getString("expected"), rs.getBoolean("hidden")), id);
        if (!fixture.equals(stored)) {
            log.warn("{} reference skipped because the stored cases differ from the seed", where);
            return;
        }
        jdbc.update("""
                INSERT INTO demo_coding_references (question_id, language, source) VALUES (?, ?, ?)
                ON CONFLICT (question_id) DO UPDATE SET language = EXCLUDED.language, source = EXCLUDED.source
                """, id, language, source);
        // The fixture check verifies these canonical outputs against the authored reference programs.
        jdbc.update("""
                INSERT INTO demo_coding_case_results (case_id, stdout)
                SELECT id, expected FROM coding_cases WHERE question_id = ?
                ON CONFLICT (case_id) DO UPDATE SET stdout = EXCLUDED.stdout
                """, id);
    }

    private static String jsonEscape(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object value, String where) {
        if (!(value instanceof Map)) {
            throw new ContentException(where + " must be a mapping");
        }
        return (Map<String, Object>) value;
    }

    private static List<Map<String, Object>> list(Object value, String where) {
        if (!(value instanceof List<?> items)) {
            throw new ContentException(where + " must be a list");
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object item : items) {
            result.add(map(item, where + " item"));
        }
        return result;
    }

    private static String text(Map<String, Object> source, String key, String where) {
        String value = rawText(source, key, where);
        if (value.isBlank()) {
            throw new ContentException(where + " " + key + " must not be blank");
        }
        return value;
    }

    /** Text that may be empty, such as a coding case with no input. */
    private static String rawText(Map<String, Object> source, String key, String where) {
        if (!(source.get(key) instanceof String value)) {
            throw new ContentException(where + " " + key + " must be text");
        }
        return value;
    }

    private static String optionalText(Map<String, Object> source, String key) {
        return source.get(key) instanceof String value && !value.isBlank() ? value : null;
    }

    private static int integer(Map<String, Object> source, String key, String where) {
        if (!(source.get(key) instanceof Integer value)) {
            throw new ContentException(where + " " + key + " must be a whole number");
        }
        return value;
    }

    /** A content file problem. Messages name the file and item, never content from a student. */
    static final class ContentException extends RuntimeException {
        ContentException(String message) {
            super(message);
        }
    }
}
