package com.campusbridge.matching;

import java.time.Instant;
import java.util.UUID;

/**
 * One line of a match explanation. {@code contributionPercent} is min(verified / required, 1) as a percentage.
 * {@code declaredLevel} is the student's self-reported level, shown for context and never scored.
 * {@code evidenceAt} is when the verified level was earned, or null without verified evidence.
 */
public record SkillMatch(UUID skillId, String slug, String name, boolean required, int minLevel, int weight,
                         int verifiedLevel, int declaredLevel, Instant evidenceAt, int contributionPercent,
                         boolean met) {
}
