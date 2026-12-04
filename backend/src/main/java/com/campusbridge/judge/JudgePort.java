package com.campusbridge.judge;

import java.util.List;
import java.util.Arrays;
import java.util.Optional;
import java.util.Set;

/**
 * The only way the application may run student code (docs/ARCHITECTURE.md section 8). An adapter talks to an
 * isolated judge such as a patched Judge0 CE on separate infrastructure. Student code is never run in the
 * application process, a shell, the app containers or the browser.
 */
public interface JudgePort {

    /** Runtimes offered by a configured judge that passed the readiness checks. */
    Set<Language> availableLanguages();

    /** Runs the same source against each input, in order, in separate sandboxes. */
    List<Result> run(Language language, String source, List<String> inputs);

    enum Language {
        PYTHON3("python3"), JAVA("java"), JAVASCRIPT("javascript");

        private final String slug;

        Language(String slug) {
            this.slug = slug;
        }

        public String slug() {
            return slug;
        }

        public static Optional<Language> fromSlug(String slug) {
            return Arrays.stream(values()).filter(language -> language.slug.equalsIgnoreCase(slug)).findFirst();
        }
    }

    record Result(SubmissionState state, String stdout, String stderr, String compileOutput) {
    }
}
