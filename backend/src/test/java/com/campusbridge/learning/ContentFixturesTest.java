package com.campusbridge.learning;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Structural checks for every demo learning fixture in {@code demo/learning/*.yml}.
 * Applies to all tracks, so teammates' files are validated by the same rules.
 */
class ContentFixturesTest {

    private static final Set<String> DIFFICULTIES = Set.of("EASY", "MEDIUM", "HARD");
    private static final Pattern HTML_TAG = Pattern.compile("<[A-Za-z!/]");
    private static final Pattern SLUG = Pattern.compile("[a-z0-9]+(-[a-z0-9]+)*");

    private static Map<String, Map<String, Object>> fixtures;

    @BeforeAll
    static void load() throws IOException {
        Resource[] resources = new PathMatchingResourcePatternResolver()
                .getResources("classpath:demo/learning/*.yml");
        Yaml yaml = new Yaml(new SafeConstructor(new LoaderOptions()));
        fixtures = new LinkedHashMap<>();
        for (Resource resource : resources) {
            try (InputStream in = resource.getInputStream()) {
                fixtures.put(resource.getFilename(), map(yaml.load(in), resource.getFilename()));
            }
        }
    }

    @Test
    void ownedTracksArePresent() {
        assertThat(fixtures).containsKeys("programming-fundamentals.yml", "dsa.yml", "sql.yml", "networking.yml",
                "operating-systems.yml", "ai-ml.yml", "backend-design.yml");
    }

    @Test
    void everyTrackHasLessonsPracticeAndAnAssessment() {
        fixtures.forEach((file, fixture) -> {
            Map<String, Object> track = map(fixture.get("track"), file + " track");
            assertThat(string(track, "slug", file)).as(file).matches(SLUG);
            assertThat(string(track, "skill", file)).as(file).matches(SLUG);
            assertThat(string(track, "title", file)).as(file).isNotBlank();
            assertThat(file).isEqualTo(track.get("slug") + ".yml");

            List<Map<String, Object>> lessons = lessons(track, file);
            assertThat(lessons).as(file + " lessons").isNotEmpty();
            for (Map<String, Object> lesson : lessons) {
                String where = file + " lesson " + lesson.get("slug");
                assertThat(string(lesson, "slug", where)).matches(SLUG);
                assertThat(string(lesson, "title", where)).isNotBlank();
                assertThat(integer(lesson, "minutes", where)).as(where).isPositive();
                String body = string(lesson, "body", where);
                assertThat(body).as(where).isNotBlank();
                assertThat(HTML_TAG.matcher(body).find()).as(where + " contains raw HTML").isFalse();
            }

            List<Map<String, Object>> practice = list(fixture.get("practice"), file + " practice");
            assertThat(practice.stream().filter(q -> "MCQ".equals(q.get("kind"))).count())
                    .as(file + " practice MCQs").isGreaterThanOrEqualTo(3);
            practice.forEach(q -> checkQuestion(q, file));

            List<Map<String, Object>> assessments = assessments(fixture, file);
            assertThat(assessments).as(file + " assessments").isNotEmpty();
            assertThat(assessments.stream().map(a -> a.get("level")).distinct().count())
                    .as(file + " one assessment per level").isEqualTo(assessments.size());
            for (Map<String, Object> assessment : assessments) {
                String where = file + " assessment " + assessment.get("slug");
                assertThat(string(assessment, "slug", where)).matches(SLUG);
                assertThat(string(assessment, "title", where)).isNotBlank();
                assertThat(integer(assessment, "level", where)).as(where).isBetween(1, 3);
                assertThat(integer(assessment, "durationSeconds", where)).as(where).isPositive();
                assertThat(integer(assessment, "passPercent", where)).as(where).isBetween(1, 100);
                List<Map<String, Object>> questions = list(assessment.get("questions"), where + " questions");
                assertThat(questions).as(where).hasSizeGreaterThanOrEqualTo(5);
                for (Map<String, Object> q : questions) {
                    checkQuestion(q, file);
                    assertThat(q.get("kind")).as(where + " is theory only").isEqualTo("MCQ");
                }
            }
        });
    }

    @Test
    void slugsAreGloballyUnique() {
        Set<String> seen = new HashSet<>();
        List<String> duplicates = new ArrayList<>();
        fixtures.forEach((file, fixture) -> {
            Map<String, Object> track = map(fixture.get("track"), file);
            List<String> slugs = new ArrayList<>();
            slugs.add("track:" + track.get("slug"));
            lessons(track, file).forEach(l -> slugs.add("lesson:" + l.get("slug")));
            assessments(fixture, file).forEach(a -> slugs.add("assessment:" + a.get("slug")));
            allQuestions(fixture, file).forEach(q -> slugs.add("question:" + q.get("slug")));
            slugs.stream().filter(s -> !seen.add(s)).forEach(duplicates::add);
        });
        assertThat(duplicates).isEmpty();
    }

    @Test
    void ownedContentMeetsTheDemoCounts() {
        long coding = 0;
        for (String file : List.of("programming-fundamentals.yml", "dsa.yml", "sql.yml")) {
            coding += list(fixtures.get(file).get("practice"), file).stream()
                    .filter(q -> "CODING".equals(q.get("kind"))).count();
        }
        assertThat(coding).as("coding prompts").isGreaterThanOrEqualTo(5);

        long sqlPrediction = list(fixtures.get("sql.yml").get("practice"), "sql.yml").stream()
                .filter(q -> String.valueOf(q.get("label")).startsWith("Theory: SQL output prediction"))
                .count();
        assertThat(sqlPrediction).as("labelled SQL output-prediction exercises").isGreaterThanOrEqualTo(3);
    }

    @Test
    void ownedTracksHaveATestForEveryLevel() {
        for (String file : List.of("programming-fundamentals.yml", "dsa.yml", "sql.yml")) {
            assertThat(assessments(fixtures.get(file), file).stream().map(a -> a.get("level")).toList())
                    .as(file + " levels").containsExactly(1, 2, 3);
        }
    }

    private static void checkQuestion(Map<String, Object> q, String file) {
        String where = file + " question " + q.get("slug");
        assertThat(string(q, "slug", where)).matches(SLUG);
        assertThat(DIFFICULTIES).as(where).contains(string(q, "difficulty", where));
        assertThat(integer(q, "points", where)).as(where).isPositive();
        assertThat(string(q, "prompt", where)).isNotBlank();
        assertThat(string(q, "explanation", where)).isNotBlank();

        switch (string(q, "kind", where)) {
            case "MCQ" -> {
                List<Map<String, Object>> options = list(q.get("options"), where + " options");
                assertThat(options).as(where).hasSizeBetween(2, 6);
                Set<String> keys = new HashSet<>();
                for (Map<String, Object> option : options) {
                    assertThat(keys.add(string(option, "key", where))).as(where + " duplicate key").isTrue();
                    assertThat(string(option, "label", where)).as(where).isNotBlank();
                }
                assertThat(keys).as(where + " answer key").contains(string(q, "answer", where));
            }
            case "CODING" -> {
                assertThat(q.get("language")).as(where).isEqualTo("python3");
                assertThat(string(q, "referenceSolution", where)).as(where).isNotBlank();
                List<Map<String, Object>> cases = list(q.get("cases"), where + " cases");
                assertThat(cases).as(where).hasSizeBetween(2, 10);
                for (Map<String, Object> c : cases) {
                    assertThat(c.get("input")).as(where + " input").isInstanceOf(String.class);
                    assertThat(string(c, "expected", where)).as(where).isNotBlank();
                    assertThat(integer(c, "weight", where)).as(where).isPositive();
                    assertThat(c.get("hidden")).as(where).isInstanceOf(Boolean.class);
                }
                assertThat(cases).as(where + " needs a sample case").anyMatch(c -> Boolean.FALSE.equals(c.get("hidden")));
                assertThat(cases).as(where + " needs a hidden case").anyMatch(c -> Boolean.TRUE.equals(c.get("hidden")));
            }
            default -> throw new AssertionError(where + " has unknown kind " + q.get("kind"));
        }
    }

    /** One {@code assessment} or an {@code assessments} list, as {@code LearningContentImporter} accepts. */
    private static List<Map<String, Object>> assessments(Map<String, Object> fixture, String file) {
        assertThat(fixture.containsKey("assessment")).as(file + " needs either assessment or assessments")
                .isNotEqualTo(fixture.containsKey("assessments"));
        return fixture.containsKey("assessment")
                ? List.of(map(fixture.get("assessment"), file + " assessment"))
                : list(fixture.get("assessments"), file + " assessments");
    }

    private static List<Map<String, Object>> lessons(Map<String, Object> track, String file) {
        List<Map<String, Object>> lessons = new ArrayList<>();
        for (Map<String, Object> module : list(track.get("modules"), file + " modules")) {
            assertThat(string(module, "title", file + " module")).isNotBlank();
            lessons.addAll(list(module.get("lessons"), file + " module lessons"));
        }
        return lessons;
    }

    private static List<Map<String, Object>> allQuestions(Map<String, Object> fixture, String file) {
        List<Map<String, Object>> questions = new ArrayList<>(list(fixture.get("practice"), file));
        assessments(fixture, file).forEach(a -> questions.addAll(list(a.get("questions"), file)));
        return questions;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object value, String where) {
        assertThat(value).as(where + " must be a mapping").isInstanceOf(Map.class);
        return (Map<String, Object>) value;
    }

    private static List<Map<String, Object>> list(Object value, String where) {
        assertThat(value).as(where + " must be a list").isInstanceOf(List.class);
        List<Map<String, Object>> items = new ArrayList<>();
        for (Object item : (List<?>) value) {
            items.add(map(item, where + " item"));
        }
        return items;
    }

    private static String string(Map<String, Object> source, String key, String where) {
        Object value = source.get(key);
        assertThat(value).as(where + " " + key + " must be text").isInstanceOf(String.class);
        return (String) value;
    }

    private static int integer(Map<String, Object> source, String key, String where) {
        Object value = source.get(key);
        assertThat(value).as(where + " " + key + " must be a whole number").isInstanceOf(Integer.class);
        return (Integer) value;
    }
}
