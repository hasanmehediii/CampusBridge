package com.campusbridge.recruitment;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.util.UUID;

/** A skill a job requires (weight 2) or prefers (weight 1), with the minimum verified level 1–3. */
@Embeddable
public class JobSkill {

    @Column(name = "skill_id", nullable = false)
    private UUID skillId;

    @Column(nullable = false)
    private boolean required;

    @Column(name = "min_level", nullable = false)
    private int minLevel;

    protected JobSkill() {
    }

    public JobSkill(UUID skillId, boolean required, int minLevel) {
        this.skillId = skillId;
        this.required = required;
        this.minLevel = minLevel;
    }

    public UUID getSkillId() {
        return skillId;
    }

    public boolean isRequired() {
        return required;
    }

    public int getMinLevel() {
        return minLevel;
    }
}
