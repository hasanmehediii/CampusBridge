package com.campusbridge.recruitment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ApplicationRepository extends JpaRepository<Application, UUID> {

    Optional<Application> findByJobIdAndStudentId(UUID jobId, UUID studentId);

    List<Application> findByStudentIdOrderByCreatedAtDesc(UUID studentId);

    List<Application> findByStudentIdAndJobIdIn(UUID studentId, Collection<UUID> jobIds);

    Page<Application> findByJobId(UUID jobId, Pageable pageable);

    Page<Application> findByJobIdAndStatus(UUID jobId, ApplicationStatus status, Pageable pageable);

    @Query("select a.jobId as jobId, count(a) as total from Application a where a.jobId in :jobIds group by a.jobId")
    List<JobApplicationCount> countByJobIds(Collection<UUID> jobIds);

    interface JobApplicationCount {
        UUID getJobId();

        long getTotal();
    }
}
