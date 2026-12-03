package com.campusbridge.organization;

import java.util.Set;

public enum OrganizationStatus {
    PENDING,
    APPROVED,
    REJECTED,
    SUSPENDED;

    /** Admin-allowed transitions. Anything else is a 409. */
    public boolean canMoveTo(OrganizationStatus target) {
        return switch (this) {
            case PENDING -> Set.of(APPROVED, REJECTED).contains(target);
            case APPROVED -> target == SUSPENDED;
            case SUSPENDED -> target == APPROVED;
            case REJECTED -> target == APPROVED;
        };
    }
}
