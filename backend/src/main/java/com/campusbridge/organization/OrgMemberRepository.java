package com.campusbridge.organization;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface OrgMemberRepository extends JpaRepository<OrgMember, OrgMember.Key> {

    List<OrgMember> findByIdUserId(UUID userId);
}
