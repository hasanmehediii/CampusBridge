package com.campusbridge.organization;

import org.junit.jupiter.api.Test;

import static com.campusbridge.organization.OrganizationStatus.APPROVED;
import static com.campusbridge.organization.OrganizationStatus.PENDING;
import static com.campusbridge.organization.OrganizationStatus.REJECTED;
import static com.campusbridge.organization.OrganizationStatus.SUSPENDED;
import static org.assertj.core.api.Assertions.assertThat;

class OrganizationStatusTest {

    @Test
    void allowsOnlyAdminWorkflowTransitions() {
        assertThat(PENDING.canMoveTo(APPROVED)).isTrue();
        assertThat(PENDING.canMoveTo(REJECTED)).isTrue();
        assertThat(PENDING.canMoveTo(SUSPENDED)).isFalse();
        assertThat(APPROVED.canMoveTo(SUSPENDED)).isTrue();
        assertThat(APPROVED.canMoveTo(PENDING)).isFalse();
        assertThat(APPROVED.canMoveTo(APPROVED)).isFalse();
        assertThat(SUSPENDED.canMoveTo(APPROVED)).isTrue();
        assertThat(REJECTED.canMoveTo(APPROVED)).isTrue();
        assertThat(REJECTED.canMoveTo(SUSPENDED)).isFalse();
    }
}
