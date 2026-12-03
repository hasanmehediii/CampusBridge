package com.campusbridge.integration;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Base for tests against a real PostgreSQL with the Flyway schema. One container serves every test class.
 * Skipped when Docker is unavailable; the build then reports those tests as skipped, not passed.
 */
@SpringBootTest(properties = "campusbridge.security.bcrypt-strength=4")
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
public abstract class IntegrationTest {

    private static PostgreSQLContainer<?> postgres;

    /** CV files written by tests go to a throwaway directory, never the real volume. */
    protected static final java.nio.file.Path CV_DIR = createCvDir();

    private static java.nio.file.Path createCvDir() {
        try {
            return java.nio.file.Files.createTempDirectory("campusbridge-cvs-");
        } catch (java.io.IOException e) {
            throw new java.io.UncheckedIOException(e);
        }
    }

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected JdbcTemplate jdbc;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        synchronized (IntegrationTest.class) {
            if (postgres == null) {
                postgres = new PostgreSQLContainer<>("postgres:17-alpine");
                postgres.start();
            }
        }
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("campusbridge.storage.cv-path", () -> CV_DIR.toString());
    }

    @BeforeEach
    void cleanDatabase() {
        jdbc.execute("""
                TRUNCATE audit_events, cv_files, student_skills, student_profiles, org_members, organizations,
                         skills, users CASCADE
                """);
    }

    protected ApiClient client() {
        return new ApiClient(mvc);
    }
}
