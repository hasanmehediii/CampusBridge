package com.campusbridge.assessment;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AttemptTimingTest {

    private static final Instant START = Instant.parse("2026-12-02T10:00:00Z");

    @Test
    void deadlineIsStartPlusDuration() {
        assertThat(AttemptTiming.deadline(START, 1800)).isEqualTo(Instant.parse("2026-12-02T10:30:00Z"));
    }

    @Test
    void writesAreAcceptedOnlyBeforeTheDeadline() {
        Instant deadline = AttemptTiming.deadline(START, 60);

        assertThat(AttemptTiming.acceptsWrite(deadline.minusMillis(1), deadline)).isTrue();
        assertThat(AttemptTiming.acceptsWrite(deadline, deadline)).isFalse();
        assertThat(AttemptTiming.acceptsWrite(deadline.plusSeconds(1), deadline)).isFalse();
    }

    @Test
    void invitationExpiryStopsNewStarts() {
        Instant expiry = START.plusSeconds(3600);

        assertThat(AttemptTiming.canStart(START, expiry)).isTrue();
        assertThat(AttemptTiming.canStart(expiry, expiry)).isFalse();
        assertThat(AttemptTiming.canStart(START, null)).isTrue();
    }

    @Test
    void rejectsNonPositiveDuration() {
        assertThatThrownBy(() -> AttemptTiming.deadline(START, 0)).isInstanceOf(IllegalArgumentException.class);
    }
}
