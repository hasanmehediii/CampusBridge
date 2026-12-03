package com.campusbridge.recruitment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

/**
 * A student's application to a job. The CV reference and requirement snapshot are fixed at creation and never
 * change. Status changes go through {@link ApplicationService}, which also records an {@link ApplicationEvent}.
 */
@Entity
@Table(name = "applications")
public class Application {

    @Id
    private UUID id;

    @Column(name = "job_id", nullable = false, updatable = false)
    private UUID jobId;

    @Column(name = "student_id", nullable = false, updatable = false)
    private UUID studentId;

    @Column(name = "cv_file_id", nullable = false, updatable = false)
    private UUID cvFileId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "requirement_snapshot", nullable = false, updatable = false, columnDefinition = "jsonb")
    private RequirementSnapshot requirementSnapshot;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ApplicationStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    @Column(nullable = false)
    private long version;

    protected Application() {
    }

    public Application(UUID jobId, UUID studentId, UUID cvFileId, RequirementSnapshot snapshot, Instant now) {
        this.id = UUID.randomUUID();
        this.jobId = jobId;
        this.studentId = studentId;
        this.cvFileId = cvFileId;
        this.requirementSnapshot = snapshot;
        this.status = ApplicationStatus.APPLIED;
        this.createdAt = now;
        this.updatedAt = now;
    }

    void moveTo(ApplicationStatus target, Instant now) {
        this.status = target;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getJobId() {
        return jobId;
    }

    public UUID getStudentId() {
        return studentId;
    }

    public UUID getCvFileId() {
        return cvFileId;
    }

    public RequirementSnapshot getRequirementSnapshot() {
        return requirementSnapshot;
    }

    public ApplicationStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
