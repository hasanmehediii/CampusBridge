package com.campusbridge.judge;

/**
 * The only way the application may run student code (docs/ARCHITECTURE.md section 8). An adapter talks to an
 * isolated judge such as a patched Judge0 CE on separate infrastructure. Student code is never run in the
 * application process, a shell, the app containers or the browser.
 */
public interface JudgePort {

    /** True only when a verified-safe judge is configured and reachable. */
    boolean available();

    /** Why code cannot run, for the UI and for 503 {@code JUDGE_DISABLED} responses. Null when available. */
    String unavailableReason();
}
