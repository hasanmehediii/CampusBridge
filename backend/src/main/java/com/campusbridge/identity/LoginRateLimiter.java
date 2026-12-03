package com.campusbridge.identity;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory limit on failed logins per email: {@value #MAX_FAILURES} failures lock the email for
 * {@link #WINDOW}. Good enough for one API process; resets on restart.
 */
@Component
public class LoginRateLimiter {

    static final int MAX_FAILURES = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);
    private static final int MAX_TRACKED = 10_000;

    private final Clock clock;
    private final ConcurrentHashMap<String, Failures> failures = new ConcurrentHashMap<>();

    public LoginRateLimiter(Clock clock) {
        this.clock = clock;
    }

    private record Failures(int count, Instant firstAt) {
    }

    public boolean isBlocked(String normalizedEmail) {
        Failures f = failures.get(normalizedEmail);
        if (f == null) {
            return false;
        }
        if (expired(f)) {
            failures.remove(normalizedEmail, f);
            return false;
        }
        return f.count() >= MAX_FAILURES;
    }

    public void recordFailure(String normalizedEmail) {
        if (failures.size() > MAX_TRACKED) {
            failures.values().removeIf(this::expired);
        }
        Instant now = clock.instant();
        failures.merge(normalizedEmail, new Failures(1, now),
                (old, ignored) -> expired(old) ? new Failures(1, now) : new Failures(old.count() + 1, old.firstAt()));
    }

    public void recordSuccess(String normalizedEmail) {
        failures.remove(normalizedEmail);
    }

    private boolean expired(Failures f) {
        return f.firstAt().plus(WINDOW).isBefore(clock.instant());
    }
}
