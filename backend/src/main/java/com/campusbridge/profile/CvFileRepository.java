package com.campusbridge.profile;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CvFileRepository extends JpaRepository<CvFile, UUID> {

    List<CvFile> findByStudentIdOrderByCreatedAtDesc(UUID studentId);

    long countByStudentId(UUID studentId);

    Optional<CvFile> findByIdAndStudentId(UUID id, UUID studentId);
}
