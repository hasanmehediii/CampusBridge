package com.campusbridge.recruitment;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import org.hibernate.annotations.BatchSize;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** A vacancy owned by one organization. Status changes go through {@link JobService}. */
@Entity
@Table(name = "jobs")
public class Job {

    @Id
    private UUID id;

    @Column(name = "org_id", nullable = false)
    private UUID orgId;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 8000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type", nullable = false, length = 16)
    private EmploymentType employmentType;

    @Enumerated(EnumType.STRING)
    @Column(name = "experience_level", nullable = false, length = 16)
    private ExperienceLevel experienceLevel;

    @Enumerated(EnumType.STRING)
    @Column(name = "work_mode", nullable = false, length = 16)
    private WorkMode workMode;

    @Column(nullable = false, length = 120)
    private String location;

    @Column(name = "salary_min")
    private Integer salaryMin;

    @Column(name = "salary_max")
    private Integer salaryMax;

    @Column(nullable = false)
    private Instant deadline;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private JobStatus status;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    @Column(nullable = false)
    private long version;

    @ElementCollection(fetch = FetchType.EAGER)
    @BatchSize(size = 100)
    @CollectionTable(name = "job_skills", joinColumns = @JoinColumn(name = "job_id"))
    private List<JobSkill> skills = new ArrayList<>();

    protected Job() {
    }

    public Job(UUID orgId, UUID createdBy, JobDetails details, List<JobSkill> skills, Instant now) {
        this.id = UUID.randomUUID();
        this.orgId = orgId;
        this.createdBy = createdBy;
        this.status = JobStatus.DRAFT;
        this.createdAt = now;
        apply(details, skills, now);
    }

    /** Editable fields, validated by the service before they reach the entity. */
    public record JobDetails(String title, String description, EmploymentType employmentType,
                             ExperienceLevel experienceLevel, WorkMode workMode, String location, Integer salaryMin,
                             Integer salaryMax, Instant deadline) {
    }

    void apply(JobDetails details, List<JobSkill> newSkills, Instant now) {
        this.title = details.title();
        this.description = details.description();
        this.employmentType = details.employmentType();
        this.experienceLevel = details.experienceLevel();
        this.workMode = details.workMode();
        this.location = details.location();
        this.salaryMin = details.salaryMin();
        this.salaryMax = details.salaryMax();
        this.deadline = details.deadline();
        this.skills.clear();
        this.skills.addAll(newSkills);
        this.updatedAt = now;
    }

    void publish(Instant now) {
        this.status = JobStatus.PUBLISHED;
        this.publishedAt = now;
        this.updatedAt = now;
    }

    void close(Instant now) {
        this.status = JobStatus.CLOSED;
        this.updatedAt = now;
    }

    /** Open for students: published and before the deadline. The organization must also be approved. */
    public boolean acceptsApplicationsAt(Instant now) {
        return status == JobStatus.PUBLISHED && now.isBefore(deadline);
    }

    public UUID getId() {
        return id;
    }

    public UUID getOrgId() {
        return orgId;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public EmploymentType getEmploymentType() {
        return employmentType;
    }

    public ExperienceLevel getExperienceLevel() {
        return experienceLevel;
    }

    public WorkMode getWorkMode() {
        return workMode;
    }

    public String getLocation() {
        return location;
    }

    public Integer getSalaryMin() {
        return salaryMin;
    }

    public Integer getSalaryMax() {
        return salaryMax;
    }

    public Instant getDeadline() {
        return deadline;
    }

    public JobStatus getStatus() {
        return status;
    }

    public Instant getPublishedAt() {
        return publishedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public List<JobSkill> getSkills() {
        return List.copyOf(skills);
    }
}
