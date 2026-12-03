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
 * Loads the demo learning content on startup when {@code DEMO_SEED_ENABLED=true}. Runs after the skill catalog
 * and is safe to run on every start.
 */
@Component
@Order(10)
@ConditionalOnProperty(name = "campusbridge.demo.seed-enabled", havingValue = "true")
public class LearningContentSeedRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(LearningContentSeedRunner.class);

    private final LearningContentImporter importer;

    public LearningContentSeedRunner(LearningContentImporter importer) {
        this.importer = importer;
    }

    @Override
    public void run(ApplicationArguments args) {
        ImportResult result = importer.importAll();
        log.info("Demo learning content: {} files, {} tracks, {} lessons, {} new questions, {} failed",
                result.files(), result.tracks(), result.lessons(), result.newQuestions(), result.failedFiles());
    }
}
