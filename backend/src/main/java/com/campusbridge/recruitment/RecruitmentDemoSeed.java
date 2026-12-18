package com.campusbridge.recruitment;

import com.campusbridge.admin.DemoSeedRunner;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.organization.OrganizationService;
import com.campusbridge.organization.OrganizationStatus;
import com.campusbridge.organization.dto.OrganizationDtos.MembershipResponse;
import com.campusbridge.recruitment.dto.JobDtos.JobRequest;
import com.campusbridge.recruitment.dto.JobDtos.JobSkillRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Demo-only skill catalog and published jobs for the three approved demo organizations. Every job description says
 * it is a fictional demo vacancy. Runs after the demo accounts exist (application ready), only with
 * {@code DEMO_SEED_ENABLED=true}, and is idempotent: existing skills (by slug) and jobs (by organization and title)
 * are skipped. Never enable it on a public deployment.
 */
@Component
@Profile("!cloud | cloud-seed")
@ConditionalOnProperty(name = "campusbridge.demo.seed-enabled", havingValue = "true")
public class RecruitmentDemoSeed {

    private static final Logger log = LoggerFactory.getLogger(RecruitmentDemoSeed.class);

    /** The seven track skills. Track slugs equal skill slugs, so match gaps can point at a track. */
    record CatalogSkill(String slug, String name, String category) {
    }

    static final List<CatalogSkill> SKILLS = List.of(
            new CatalogSkill("programming-fundamentals", "Programming Fundamentals", "Programming"),
            new CatalogSkill("dsa", "Data Structures and Algorithms", "Programming"),
            new CatalogSkill("sql", "SQL and Databases", "Data"),
            new CatalogSkill("networking", "Computer Networking", "Systems"),
            new CatalogSkill("operating-systems", "Operating Systems", "Systems"),
            new CatalogSkill("ai-ml", "AI and Machine Learning Theory", "Data"),
            new CatalogSkill("backend-design", "Backend Design and Logic", "Programming"));

    record DemoJob(String recruiterLocal, String title, EmploymentType type, ExperienceLevel level, WorkMode mode,
                   String location, Integer salaryMin, Integer salaryMax, int deadlineDays, String description,
                   Map<String, Integer> required, Map<String, Integer> preferred) {
    }

    private static final String FICTIONAL = "\n\nFictional demo vacancy created by the CampusBridge demo seed.";

    static final List<DemoJob> JOBS = List.of(
            new DemoJob("hr.lumen", "Junior Backend Engineer", EmploymentType.FULL_TIME, ExperienceLevel.ENTRY,
                    WorkMode.HYBRID, "Dhaka", 35000, 50000, 45,
                    "Build and test REST APIs for a scheduling product used by clinics. You will write "
                            + "validated endpoints, SQL queries and integration tests with a senior mentor.",
                    Map.of("backend-design", 2, "sql", 2), Map.of("programming-fundamentals", 1)),
            new DemoJob("hr.lumen", "Software Engineering Intern", EmploymentType.INTERNSHIP, ExperienceLevel.ENTRY,
                    WorkMode.ONSITE, "Dhaka", 15000, 20000, 60,
                    "A six-month internship fixing bugs and adding small features to internal tools. Good "
                            + "fundamentals and curiosity matter more than any framework.",
                    Map.of("programming-fundamentals", 1, "dsa", 1), Map.of("sql", 1)),
            new DemoJob("hr.lumen", "QA Automation Engineer (Part-time)", EmploymentType.PART_TIME,
                    ExperienceLevel.ENTRY, WorkMode.REMOTE, "Dhaka", 18000, 25000, 50,
                    "Write automated API and browser checks, 20 hours a week, alongside the product team.",
                    Map.of("programming-fundamentals", 1), Map.of("backend-design", 1)),
            new DemoJob("hr.padma", "Junior Data Analyst", EmploymentType.FULL_TIME, ExperienceLevel.ENTRY,
                    WorkMode.ONSITE, "Chattogram", 30000, 42000, 45,
                    "Turn shipping and port data into weekly reports. Most of the work is SQL: joins, "
                            + "grouping and checking that numbers add up.",
                    Map.of("sql", 2), Map.of("ai-ml", 1)),
            new DemoJob("hr.padma", "Machine Learning Intern", EmploymentType.INTERNSHIP, ExperienceLevel.ENTRY,
                    WorkMode.HYBRID, "Chattogram", 18000, 25000, 55,
                    "Help evaluate demand-forecasting models: prepare data, compare metrics and document "
                            + "what works.",
                    Map.of("ai-ml", 1, "programming-fundamentals", 1), Map.of("dsa", 1)),
            new DemoJob("hr.padma", "Database Engineer", EmploymentType.FULL_TIME, ExperienceLevel.JUNIOR,
                    WorkMode.REMOTE, "Chattogram", 45000, 65000, 40,
                    "Design schemas, tune queries and run migrations for our analytics platform.",
                    Map.of("sql", 3, "backend-design", 1), Map.of("operating-systems", 1)),
            new DemoJob("hr.meghna", "Network Support Engineer", EmploymentType.FULL_TIME, ExperienceLevel.ENTRY,
                    WorkMode.ONSITE, "Sylhet", 28000, 38000, 45,
                    "Monitor and troubleshoot client networks: addressing, DNS, routing and firewall rules.",
                    Map.of("networking", 2), Map.of("operating-systems", 1)),
            new DemoJob("hr.meghna", "Cloud Operations Intern", EmploymentType.INTERNSHIP, ExperienceLevel.ENTRY,
                    WorkMode.HYBRID, "Sylhet", 15000, 22000, 60,
                    "Learn to operate Linux servers and containers: processes, memory, logs and networking.",
                    Map.of("operating-systems", 1, "networking", 1), Map.of("backend-design", 1)));

    private final JobService jobs;
    private final JobRepository jobRepository;
    private final OrganizationService organizations;
    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Clock clock;

    public RecruitmentDemoSeed(JobService jobs, JobRepository jobRepository, OrganizationService organizations,
                               JdbcTemplate jdbc, TransactionTemplate tx, Clock clock) {
        this.jobs = jobs;
        this.jobRepository = jobRepository;
        this.organizations = organizations;
        this.jdbc = jdbc;
        this.tx = tx;
        this.clock = clock;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        seed();
    }

    /** @return the number of jobs created by this call */
    public int seed() {
        int skills = tx.execute(status -> seedSkills());
        int created = 0;
        for (DemoJob job : JOBS) {
            created += tx.execute(status -> seedJob(job)) ? 1 : 0;
        }
        log.info("Recruitment demo seed finished: {} new skills, {} new published demo jobs", skills, created);
        return created;
    }

    private int seedSkills() {
        int inserted = 0;
        Timestamp now = Timestamp.from(clock.instant());
        for (CatalogSkill s : SKILLS) {
            inserted += jdbc.update("""
                    INSERT INTO skills (id, slug, name, category, created_at) VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT (slug) DO NOTHING
                    """, UUID.randomUUID(), s.slug(), s.name(), s.category(), now);
        }
        return inserted;
    }

    private boolean seedJob(DemoJob job) {
        UUID recruiterId = jdbc.query("SELECT id FROM users WHERE email = ? AND role = 'RECRUITER'",
                rs -> rs.next() ? rs.getObject(1, UUID.class) : null,
                job.recruiterLocal() + "@" + DemoSeedRunner.DOMAIN);
        if (recruiterId == null) {
            return false;
        }
        List<MembershipResponse> memberships = organizations.membershipsOf(recruiterId);
        if (memberships.isEmpty() || memberships.getFirst().status() != OrganizationStatus.APPROVED) {
            return false;
        }
        UUID orgId = memberships.getFirst().organizationId();
        if (jobRepository.existsByOrgIdAndTitle(orgId, job.title())) {
            return false;
        }
        CurrentUser recruiter = new CurrentUser(recruiterId, Role.RECRUITER);
        Instant deadline = clock.instant().plus(Duration.ofDays(job.deadlineDays())).truncatedTo(ChronoUnit.HOURS);
        List<JobSkillRequest> skills = new ArrayList<>();
        job.required().forEach((slug, level) -> skills.add(new JobSkillRequest(skillId(slug), true, level)));
        job.preferred().forEach((slug, level) -> skills.add(new JobSkillRequest(skillId(slug), false, level)));
        var created = jobs.create(orgId, new JobRequest(job.title(), job.description() + FICTIONAL, job.type(),
                job.level(), job.mode(), job.location(), job.salaryMin(), job.salaryMax(), deadline, skills),
                recruiter);
        jobs.publish(orgId, created.id(), recruiter);
        return true;
    }

    private UUID skillId(String slug) {
        return jdbc.queryForObject("SELECT id FROM skills WHERE slug = ?", UUID.class, slug);
    }
}
