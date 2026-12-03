package com.campusbridge.matching;

import com.campusbridge.matching.MatchCalculator.Requirement;
import com.campusbridge.matching.MatchCalculator.StudentLevel;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MatchCalculatorTest {

    private static final UUID JAVA = UUID.randomUUID();
    private static final UUID SQL = UUID.randomUUID();
    private static final UUID GIT = UUID.randomUUID();
    private static final Instant EVIDENCE = Instant.parse("2026-12-01T10:00:00Z");

    private static Requirement required(UUID id, String name, int level) {
        return new Requirement(id, name.toLowerCase(), name, true, level);
    }

    private static Requirement preferred(UUID id, String name, int level) {
        return new Requirement(id, name.toLowerCase(), name, false, level);
    }

    private static StudentLevel verified(int level) {
        return new StudentLevel(level, 0, EVIDENCE);
    }

    @Test
    void systemDesignExampleIsSixtyPercent() {
        // Java required 2, SQL required 2, Git preferred 1; student verified 2, 1, 0 → (2·1 + 2·0.5 + 1·0) / 5.
        MatchResult result = MatchCalculator.calculate(
                List.of(required(JAVA, "Java", 2), required(SQL, "SQL", 2), preferred(GIT, "Git", 1)),
                Map.of(JAVA, verified(2), SQL, verified(1)));

        assertThat(result.available()).isTrue();
        assertThat(result.score()).isEqualTo(60);
        assertThat(result.matched()).extracting(SkillMatch::name).containsExactly("Java");
        assertThat(result.gaps()).extracting(SkillMatch::name).containsExactly("SQL", "Git");
        assertThat(result.skills()).extracting(SkillMatch::contributionPercent).containsExactly(100, 50, 0);
        assertThat(result.skills()).extracting(SkillMatch::weight).containsExactly(2, 2, 1);
        assertThat(result.skills().get(0).evidenceAt()).isEqualTo(EVIDENCE);
        assertThat(result.skills().get(2).evidenceAt()).isNull();
    }

    @Test
    void noRequirementsMeansUnavailableNotHundredPercent() {
        MatchResult result = MatchCalculator.calculate(List.of(), Map.of(JAVA, verified(3)));
        assertThat(result.available()).isFalse();
        assertThat(result.score()).isNull();
        assertThat(result.skills()).isEmpty();
    }

    @Test
    void levelsAboveTheRequirementAreCappedAtFullContribution() {
        MatchResult result = MatchCalculator.calculate(List.of(required(JAVA, "Java", 1), required(SQL, "SQL", 3)),
                Map.of(JAVA, verified(3)));
        // (2·1 + 2·0) / 4 = 50, not more because Java exceeds its requirement.
        assertThat(result.score()).isEqualTo(50);
    }

    @Test
    void declaredLevelsAreReportedButNeverScored() {
        MatchResult result = MatchCalculator.calculate(List.of(required(JAVA, "Java", 2)),
                Map.of(JAVA, new StudentLevel(0, 3, null)));
        assertThat(result.score()).isZero();
        assertThat(result.skills().getFirst().declaredLevel()).isEqualTo(3);
        assertThat(result.skills().getFirst().met()).isFalse();
    }

    @Test
    void roundsHalfUpDeterministically() {
        // One required skill at level 1 of 3 and one preferred met: (2·1/3 + 1·1) / 3 = 0.5555… → 56.
        MatchResult a = MatchCalculator.calculate(List.of(required(JAVA, "Java", 3), preferred(GIT, "Git", 1)),
                Map.of(JAVA, verified(1), GIT, verified(1)));
        assertThat(a.score()).isEqualTo(56);
        // Exactly half: preferred met, preferred missing → 50.
        MatchResult b = MatchCalculator.calculate(List.of(preferred(JAVA, "Java", 1), preferred(GIT, "Git", 1)),
                Map.of(JAVA, verified(1)));
        assertThat(b.score()).isEqualTo(50);
        // Required level 2 of 3 alone → 66.67 → 67.
        MatchResult c = MatchCalculator.calculate(List.of(required(SQL, "SQL", 3)), Map.of(SQL, verified(2)));
        assertThat(c.score()).isEqualTo(67);
        assertThat(c.skills().getFirst().contributionPercent()).isEqualTo(67);
    }

    @Test
    void allRequirementsMetIsHundredAndNoneIsZero() {
        List<Requirement> reqs = List.of(required(JAVA, "Java", 2), preferred(GIT, "Git", 1));
        assertThat(MatchCalculator.calculate(reqs, Map.of(JAVA, verified(2), GIT, verified(1))).score())
                .isEqualTo(100);
        assertThat(MatchCalculator.calculate(reqs, Map.of()).score()).isZero();
    }

    @Test
    void rejectsInvalidRequirementLevels() {
        assertThatThrownBy(() -> required(JAVA, "Java", 0)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> required(JAVA, "Java", 4)).isInstanceOf(IllegalArgumentException.class);
    }
}
