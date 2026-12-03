package com.campusbridge.admin;

import com.campusbridge.common.PageResponse;
import com.campusbridge.identity.AuthenticatedUser;
import com.campusbridge.identity.IdentityService;
import com.campusbridge.identity.IdentityService.UserSummary;
import com.campusbridge.organization.Organization;
import com.campusbridge.organization.OrganizationService;
import com.campusbridge.organization.OrganizationStatus;
import com.campusbridge.organization.dto.OrganizationDtos.ChangeOrganizationStatusRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** Organization approval. The security filter restricts /api/v1/admin/** to ADMIN; the service checks again. */
@RestController
@RequestMapping("/api/v1/admin/organizations")
public class AdminOrganizationController {

    private final OrganizationService organizations;
    private final IdentityService identity;

    public AdminOrganizationController(OrganizationService organizations, IdentityService identity) {
        this.organizations = organizations;
        this.identity = identity;
    }

    public record AdminOrganizationResponse(UUID id, String name, String website, String description,
                                            OrganizationStatus status, Instant createdAt, Instant approvedAt,
                                            String ownerName, String ownerEmail) {
    }

    @GetMapping
    PageResponse<AdminOrganizationResponse> list(@RequestParam(required = false) OrganizationStatus status,
                                                 @RequestParam(required = false) Integer page,
                                                 @RequestParam(required = false) Integer size) {
        var result = organizations.list(status, PageRequest.of(PageResponse.clampPage(page),
                PageResponse.clampSize(size), Sort.by("createdAt").ascending().and(Sort.by("id"))));
        Map<UUID, UserSummary> owners = identity.getAll(
                result.getContent().stream().map(Organization::getCreatedBy).toList());
        return PageResponse.of(result, org -> toResponse(org, owners.get(org.getCreatedBy())));
    }

    @PatchMapping("/{orgId}/status")
    AdminOrganizationResponse changeStatus(@PathVariable UUID orgId,
                                           @Valid @RequestBody ChangeOrganizationStatusRequest request,
                                           @AuthenticationPrincipal AuthenticatedUser principal) {
        Organization org = organizations.changeStatus(orgId, request.status(), principal.currentUser());
        return toResponse(org, identity.get(org.getCreatedBy()));
    }

    private static AdminOrganizationResponse toResponse(Organization org, UserSummary owner) {
        return new AdminOrganizationResponse(org.getId(), org.getName(), org.getWebsite(), org.getDescription(),
                org.getStatus(), org.getCreatedAt(), org.getApprovedAt(),
                owner == null ? null : owner.displayName(), owner == null ? null : owner.email());
    }
}
