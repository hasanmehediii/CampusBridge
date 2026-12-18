package com.campusbridge.matching;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Deterministic, explainable job match from system design section 8. Not AI and not a hiring gate.
 *
 * <p>For each job skill: contribution = min(verified / required, 1). Required skills weigh 2, preferred skills 1.
 * {@code score = round(100 * sum(weight * contribution) / sum(weight))}, rounding half up. A job with no skills has
 * no match ("unavailable"), never 100%. Only verified levels count; declared levels are reported separately. No
 * demographics, CGPA or university are inputs.
 */
public final class MatchCalculator {

    public static final int REQUIRED_WEIGHT = 2;
    public static final int PREFERRED_WEIGHT = 1;
    public static final int CONTRIBUTION_SCALE = 10;

    private MatchCalculator() {
    }

    /** One job skill requirement. {@code minLevel} is 1–3. */
    public record Requirement(UUID skillId, String slug, String name, boolean required, int minLevel) {

        public Requirement {
            if (minLevel < 1 || minLevel > 3) {
                throw new IllegalArgumentException("minLevel must be between 1 and 3");
            }
        }
    }

    /** A student's levels for one skill. Missing skills count as level 0. */
    public record StudentLevel(int verifiedLevel, int declaredLevel, Instant evidenceAt) {

        static final StudentLevel NONE = new StudentLevel(0, 0, null);
    }

    public static MatchResult calculate(List<Requirement> requirements, Map<UUID, StudentLevel> levels) {
        if (requirements.isEmpty()) {
            return new MatchResult(false, null, List.of());
        }
        BigDecimal earned = BigDecimal.ZERO;
        int totalWeight = 0;
        List<SkillMatch> skills = new ArrayList<>(requirements.size());
        for (Requirement r : requirements) {
            StudentLevel level = levels.getOrDefault(r.skillId(), StudentLevel.NONE);
            int weight = r.required() ? REQUIRED_WEIGHT : PREFERRED_WEIGHT;
            int counted = Math.min(Math.max(level.verifiedLevel(), 0), r.minLevel());
            BigDecimal contribution = BigDecimal.valueOf(counted)
                    .divide(BigDecimal.valueOf(r.minLevel()), CONTRIBUTION_SCALE, RoundingMode.HALF_UP);
            earned = earned.add(contribution.multiply(BigDecimal.valueOf(weight)));
            totalWeight += weight;
            skills.add(new SkillMatch(r.skillId(), r.slug(), r.name(), r.required(), r.minLevel(), weight,
                    level.verifiedLevel(), level.declaredLevel(), level.verifiedLevel() > 0 ? level.evidenceAt() : null,
                    contribution.multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.HALF_UP).intValue(),
                    level.verifiedLevel() >= r.minLevel()));
        }
        int score = earned.multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(totalWeight), 0, RoundingMode.HALF_UP).intValue();
        return new MatchResult(true, score, List.copyOf(skills));
    }
}
