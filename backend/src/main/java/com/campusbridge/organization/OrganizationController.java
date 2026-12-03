package com.campusbridge.organization;

import com.campusbridge.identity.AuthenticatedUser;
import com.campusbridge.organization.dto.OrganizationDtos.OrganizationResponse;
import com.campusbridge.organization.dto.OrganizationDtos.UpdateOrganizationRequest;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Recruiter view of their own organization. Membership is checked on every call. */
@RestController
@RequestMapping("/api/v1/organizations")
public class OrganizationController {

    private final OrganizationService service;

    public OrganizationController(OrganizationService service) {
        this.service = service;
    }

    @GetMapping("/{orgId}")
    OrganizationResponse get(@PathVariable UUID orgId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return OrganizationResponse.from(service.requireMember(orgId, principal.currentUser()));
    }

    @PatchMapping("/{orgId}")
    OrganizationResponse update(@PathVariable UUID orgId, @Valid @RequestBody UpdateOrganizationRequest request,
                                @AuthenticationPrincipal AuthenticatedUser principal) {
        return OrganizationResponse.from(service.updateDetails(orgId, request, principal.currentUser()));
    }
}
