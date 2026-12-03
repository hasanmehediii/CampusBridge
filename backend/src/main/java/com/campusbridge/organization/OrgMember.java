package com.campusbridge.organization;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "org_members")
public class OrgMember {

    @EmbeddedId
    private Key id;

    @Enumerated(EnumType.STRING)
    @Column(name = "member_role", nullable = false, length = 16)
    private MemberRole memberRole;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected OrgMember() {
    }

    public OrgMember(UUID orgId, UUID userId, MemberRole memberRole, Instant now) {
        this.id = new Key(orgId, userId);
        this.memberRole = memberRole;
        this.createdAt = now;
    }

    public UUID getOrgId() {
        return id.orgId;
    }

    public UUID getUserId() {
        return id.userId;
    }

    public MemberRole getMemberRole() {
        return memberRole;
    }

    @Embeddable
    public record Key(@Column(name = "org_id") UUID orgId, @Column(name = "user_id") UUID userId)
            implements Serializable {
    }
}
