package com.campusbridge.assessment;

import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyQuestionsRequest;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyResult;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyTestDetail;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyTestRequest;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyTestSummary;
import com.campusbridge.assessment.dto.CompanyTestDtos.InviteRequest;
import com.campusbridge.identity.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Company tests for approved members of the owning organization. The service checks membership. */
@RestController
@RequestMapping("/api/v1/organizations/{orgId}")
public class CompanyTestController {

    private final CompanyTestService service;

    public CompanyTestController(CompanyTestService service) {
        this.service = service;
    }

    @GetMapping("/assessments")
    List<CompanyTestSummary> list(@PathVariable UUID orgId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.list(orgId, principal.currentUser());
    }

    @PostMapping("/assessments")
    @ResponseStatus(HttpStatus.CREATED)
    CompanyTestDetail create(@PathVariable UUID orgId, @Valid @RequestBody CompanyTestRequest request,
                             @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.create(orgId, request, principal.currentUser());
    }

    @GetMapping("/assessments/{testId}")
    CompanyTestDetail get(@PathVariable UUID orgId, @PathVariable UUID testId,
                          @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.get(orgId, testId, principal.currentUser());
    }

    @PutMapping("/assessments/{testId}")
    CompanyTestDetail update(@PathVariable UUID orgId, @PathVariable UUID testId,
                             @Valid @RequestBody CompanyTestRequest request,
                             @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.update(orgId, testId, request, principal.currentUser());
    }

    @PutMapping("/assessments/{testId}/questions")
    CompanyTestDetail questions(@PathVariable UUID orgId, @PathVariable UUID testId,
                                @Valid @RequestBody CompanyQuestionsRequest request,
                                @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.replaceQuestions(orgId, testId, request.questions(), principal.currentUser());
    }

    @PostMapping("/assessments/{testId}/publish")
    CompanyTestDetail publish(@PathVariable UUID orgId, @PathVariable UUID testId,
                              @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.publish(orgId, testId, principal.currentUser());
    }

    @PostMapping("/assessments/{testId}/invitations")
    List<CompanyResult> invite(@PathVariable UUID orgId, @PathVariable UUID testId,
                               @Valid @RequestBody InviteRequest request,
                               @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.invite(orgId, testId, request.applicationIds(), request.expiresAt(), principal.currentUser());
    }

    @GetMapping("/assessments/{testId}/results")
    List<CompanyResult> results(@PathVariable UUID orgId, @PathVariable UUID testId,
                                @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.results(orgId, testId, principal.currentUser());
    }

    @GetMapping("/applications/{applicationId}/invitations")
    List<CompanyResult> applicationInvitations(@PathVariable UUID orgId, @PathVariable UUID applicationId,
                                               @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.resultsOfApplication(orgId, applicationId, principal.currentUser());
    }
}
