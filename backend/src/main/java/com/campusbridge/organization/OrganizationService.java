package com.campusbridge.organization;

import com.campusbridge.common.ApiException;
import com.campusbridge.common.audit.AuditService;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.organization.dto.OrganizationDtos.MembershipResponse;
import com.campusbridge.organization.dto.OrganizationDtos.UpdateOrganizationRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Organizations and recruiter membership. Other modules call {@link #requireMember} or
 * {@link #requireApprovedMember} before touching organization-owned data. Non-members get 404 so that
 * organization IDs reveal nothing.
 */
@Service
public class OrganizationService {

    private final OrganizationRepository organizations;
    private final OrgMemberRepository members;
    private final AuditService audit;
    private final Clock clock;

    public OrganizationService(OrganizationRepository organizations, OrgMemberRepository members,
                               AuditService audit, Clock clock) {
        this.organizations = organizations;
        this.members = members;
        this.audit = audit;
        this.clock = clock;
    }

    /** Creates a PENDING organization owned by the new recruiter. Called inside recruiter registration. */
    @Transactional
    public Organization createPending(String name, String website, String description, UUID ownerId) {
        var now = clock.instant();
        Organization org = organizations.save(new Organization(name, website, description, ownerId, now));
        members.save(new OrgMember(org.getId(), ownerId, MemberRole.OWNER, now));
        audit.record(ownerId, "ORGANIZATION_REGISTERED", "ORGANIZATION", org.getId(), null);
        return org;
    }

    @Transactional(readOnly = true)
    public List<MembershipResponse> membershipsOf(UUID userId) {
        List<OrgMember> memberships = members.findByIdUserId(userId);
        if (memberships.isEmpty()) {
            return List.of();
        }
        Map<UUID, Organization> byId = organizations.findAllById(
                        memberships.stream().map(OrgMember::getOrgId).toList()).stream()
                .collect(Collectors.toMap(Organization::getId, Function.identity()));
        return memberships.stream()
                .map(m -> {
                    Organization org = byId.get(m.getOrgId());
                    return new MembershipResponse(org.getId(), org.getName(), org.getStatus(), m.getMemberRole());
                })
                .sorted(Comparator.comparing(MembershipResponse::name))
                .toList();
    }

    /** The organization, if the user is a recruiter member of it (any status). Otherwise 404. */
    @Transactional(readOnly = true)
    public Organization requireMember(UUID orgId, CurrentUser user) {
        if (!user.is(Role.RECRUITER) || !members.existsById(new OrgMember.Key(orgId, user.id()))) {
            throw ApiException.notFound("Organization");
        }
        return organizations.findById(orgId).orElseThrow(() -> ApiException.notFound("Organization"));
    }

    /** As {@link #requireMember}, and the organization must be APPROVED. Use for jobs, tests and applicants. */
    @Transactional(readOnly = true)
    public Organization requireApprovedMember(UUID orgId, CurrentUser user) {
        Organization org = requireMember(orgId, user);
        if (org.getStatus() != OrganizationStatus.APPROVED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ORGANIZATION_NOT_APPROVED",
                    "An administrator must approve this organization first");
        }
        return org;
    }

    @Transactional(readOnly = true)
    public boolean isApproved(UUID orgId) {
        return organizations.findById(orgId).map(o -> o.getStatus() == OrganizationStatus.APPROVED).orElse(false);
    }

    @Transactional
    public Organization updateDetails(UUID orgId, UpdateOrganizationRequest request, CurrentUser user) {
        Organization org = requireMember(orgId, user);
        org.updateDetails(request.name().strip(), blankToNull(request.website()), blankToNull(request.description()),
                clock.instant());
        audit.record(user.id(), "ORGANIZATION_UPDATED", "ORGANIZATION", orgId, null);
        return org;
    }

    @Transactional(readOnly = true)
    public Page<Organization> list(OrganizationStatus status, Pageable pageable) {
        return status == null ? organizations.findAll(pageable) : organizations.findByStatus(status, pageable);
    }

    /** Admin-only status change. The caller (admin module) has already checked the ADMIN role. */
    @Transactional
    public Organization changeStatus(UUID orgId, OrganizationStatus target, CurrentUser admin) {
        if (!admin.is(Role.ADMIN)) {
            throw ApiException.forbidden("Only administrators can change organization status");
        }
        Organization org = organizations.findById(orgId).orElseThrow(() -> ApiException.notFound("Organization"));
        if (!org.getStatus().canMoveTo(target)) {
            throw ApiException.conflict("INVALID_TRANSITION",
                    "Cannot change status from " + org.getStatus() + " to " + target);
        }
        String detail = org.getStatus() + "->" + target;
        org.changeStatus(target, admin.id(), clock.instant());
        organizations.flush();
        audit.record(admin.id(), "ORGANIZATION_STATUS_CHANGED", "ORGANIZATION", orgId, detail);
        return org;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
