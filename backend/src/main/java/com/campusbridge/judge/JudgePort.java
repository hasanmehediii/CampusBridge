package com.campusbridge.judge;

import java.util.List;

/**
 * The only way the application may run student code (docs/ARCHITECTURE.md section 8). An adapter talks to an
 * isolated judge such as a patched Judge0 CE on separate infrastructure. Student code is never run in the
 * application process, a shell, the app containers or the browser.
 */
public interface JudgePort {

    /** True only when a verified-safe judge is configured and reachable. */
    boolean available();

    /** Runs the same Python source against each input, in order, in separate sandboxes. */
    List<Result> runPython(String source, List<String> inputs);

    record Result(SubmissionState state, String stdout, String stderr, String compileOutput) {
    }
}
