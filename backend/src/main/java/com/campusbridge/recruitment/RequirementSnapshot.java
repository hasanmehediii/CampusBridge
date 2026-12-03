package com.campusbridge.recruitment;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * What the student applied to, frozen at application time and stored as JSON. Later job edits do not change it.
 * Match explanations for an application use these requirements.
 */
public record RequirementSnapshot(UUID jobId, String jobTitle, UUID organizationId, String organizationName,
                                  Instant deadline, List<SkillRequirement> skills) {

    public record SkillRequirement(UUID skillId, String slug, String name, boolean required, int minLevel) {
    }
}
