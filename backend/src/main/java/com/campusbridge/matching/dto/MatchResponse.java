package com.campusbridge.matching.dto;

import com.campusbridge.matching.MatchResult;
import com.campusbridge.matching.SkillMatch;

import java.util.List;
import java.util.UUID;

/**
 * Explained match for one job. {@code score} is null and {@code available} false when the job lists no skills.
 * {@code recommendations} name the learning track for each gap; track slugs equal skill slugs by convention.
 */
public record MatchResponse(UUID jobId, boolean available, Integer score, List<SkillMatch> skills,
                            List<String> matched, List<Gap> gaps, List<Recommendation> recommendations) {

    public record Gap(UUID skillId, String slug, String skill, boolean required, int verified, int requiredLevel) {
    }

    public record Recommendation(String skillSlug, String skillName, String trackSlug) {
    }

    public static MatchResponse from(UUID jobId, MatchResult result) {
        List<SkillMatch> gaps = result.gaps();
        return new MatchResponse(jobId, result.available(), result.score(), result.skills(),
                result.matched().stream().map(SkillMatch::name).toList(),
                gaps.stream().map(g -> new Gap(g.skillId(), g.slug(), g.name(), g.required(), g.verifiedLevel(),
                        g.minLevel())).toList(),
                gaps.stream().map(g -> new Recommendation(g.slug(), g.name(), g.slug())).toList());
    }
}
