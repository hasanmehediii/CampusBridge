package com.campusbridge.matching;

import java.util.List;

/**
 * A match score with its per-skill explanation. {@code score} is null when {@code available} is false, which
 * happens when the job lists no skills.
 */
public record MatchResult(boolean available, Integer score, List<SkillMatch> skills) {

    public List<SkillMatch> matched() {
        return skills.stream().filter(SkillMatch::met).toList();
    }

    public List<SkillMatch> gaps() {
        return skills.stream().filter(s -> !s.met()).toList();
    }
}
