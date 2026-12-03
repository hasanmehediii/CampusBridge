package com.campusbridge.profile.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class SkillDtos {

    private SkillDtos() {
    }

    /** Self-declared and platform-verified levels are always reported separately. */
    public record StudentSkillResponse(UUID skillId, String slug, String name, String category, int declaredLevel,
                                       int verifiedLevel, Instant evidenceAt) {
    }

    public record DeclaredSkill(@NotNull UUID skillId,
                                @NotNull @Min(1) @Max(3) Integer level) {
    }

    /** Replaces the whole self-declared set. Verified levels are never set here. */
    public record UpdateDeclaredSkillsRequest(@NotNull @Size(max = 50) List<@NotNull @Valid DeclaredSkill> skills) {
    }
}
