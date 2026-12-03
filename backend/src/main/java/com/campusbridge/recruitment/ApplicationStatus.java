package com.campusbridge.recruitment;

import java.util.EnumSet;
import java.util.Set;

/**
 * Application lifecycle from the system design: APPLIED → INVITED → ASSESSED → SHORTLISTED → OFFERED/REJECTED.
 * Recruiters may shortlist or reject directly. Students may withdraw from any nonterminal status. INVITED and
 * ASSESSED are set only by the assessment module through {@link ApplicationService}.
 */
public enum ApplicationStatus {
    APPLIED,
    INVITED,
    ASSESSED,
    SHORTLISTED,
    OFFERED,
    REJECTED,
    WITHDRAWN;

    /** Statuses a recruiter can set by hand. Invitations and results come from the assessment module. */
    public static final Set<ApplicationStatus> RECRUITER_DECISIONS = EnumSet.of(SHORTLISTED, OFFERED, REJECTED);

    public boolean isTerminal() {
        return this == OFFERED || this == REJECTED || this == WITHDRAWN;
    }

    public boolean canMoveTo(ApplicationStatus target) {
        if (isTerminal() || target == this) {
            return false;
        }
        return switch (target) {
            case APPLIED -> false;
            case INVITED -> this == APPLIED || this == SHORTLISTED;
            case ASSESSED -> this == INVITED;
            case SHORTLISTED -> this == APPLIED || this == INVITED || this == ASSESSED;
            case OFFERED -> this == SHORTLISTED;
            case REJECTED, WITHDRAWN -> true;
        };
    }
}
