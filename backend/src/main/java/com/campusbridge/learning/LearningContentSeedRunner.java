package com.campusbridge.learning;

import com.campusbridge.learning.LearningContentImporter.ImportResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Loads the bundled learning content after the skill catalog. The import is safe to run on every start.
 */
@Component
@Order(10)
@ConditionalOnProperty(name = "campusbridge.content.seed-enabled", havingValue = "true")
public class LearningContentSeedRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(LearningContentSeedRunner.class);

    private final LearningContentImporter importer;

    public LearningContentSeedRunner(LearningContentImporter importer) {
        this.importer = importer;
    }

    @Override
    public void run(ApplicationArguments args) {
        ImportResult result = importer.importAll();
        log.info("Bundled learning content: {} files, {} tracks, {} lessons, {} new questions, {} failed",
                result.files(), result.tracks(), result.lessons(), result.newQuestions(), result.failedFiles());
        if (result.files() == 0 || result.failedFiles() != 0) {
            throw new IllegalStateException("Bundled learning content import was incomplete");
        }
    }
}
