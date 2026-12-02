package com.campusbridge.assessment;

import java.time.Duration;
import java.time.Instant;
import java.util.Objects;

/**
 * Server-side timer rules. The client only displays the deadline; the server decides.
 * The deadline instant itself is already late.
 */
public final class AttemptTiming {

    private AttemptTiming() {
    }

    public static Instant deadline(Instant startedAt, int durationSeconds) {
        Objects.requireNonNull(startedAt, "startedAt");
        if (durationSeconds <= 0) {
            throw new IllegalArgumentException("Duration must be positive");
        }
        return startedAt.plus(Duration.ofSeconds(durationSeconds));
    }

    /** Whether an answer save or final submit at {@code now} is on time. */
    public static boolean acceptsWrite(Instant now, Instant deadline) {
        return now.isBefore(deadline);
    }

    /** Whether an invitation still allows starting, given its optional expiry. */
    public static boolean canStart(Instant now, Instant invitationExpiresAt) {
        return invitationExpiresAt == null || now.isBefore(invitationExpiresAt);
    }
}
