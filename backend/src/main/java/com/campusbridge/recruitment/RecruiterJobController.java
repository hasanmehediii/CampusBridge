package com.campusbridge.recruitment;

import com.campusbridge.common.PageResponse;
import com.campusbridge.identity.AuthenticatedUser;
import com.campusbridge.profile.CvController;
import com.campusbridge.recruitment.dto.ApplicationDtos.ApplicantSummaryResponse;
import com.campusbridge.recruitment.dto.ApplicationDtos.RecruiterApplicationResponse;
import com.campusbridge.recruitment.dto.ApplicationDtos.StatusChangeRequest;
import com.campusbridge.recruitment.dto.JobDtos.JobRequest;
import com.campusbridge.recruitment.dto.JobDtos.RecruiterJobResponse;
import jakarta.validation.Valid;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * Recruiter job management and applicant review. Every call checks approved membership of {@code orgId} and that
 * the job or application belongs to it; anything else is 404 (or 403 while the organization is not approved).
 */
@RestController
@RequestMapping("/api/v1/organizations/{orgId}")
public class RecruiterJobController {

    private final JobService jobs;
    private final ApplicationService applications;

    public RecruiterJobController(JobService jobs, ApplicationService applications) {
        this.jobs = jobs;
        this.applications = applications;
    }

    @GetMapping("/jobs")
    PageResponse<RecruiterJobResponse> list(@PathVariable UUID orgId,
                                            @RequestParam(required = false) JobStatus status,
                                            @RequestParam(required = false) Integer page,
                                            @RequestParam(required = false) Integer size,
                                            @AuthenticationPrincipal AuthenticatedUser principal) {
        return jobs.listOwn(orgId, status, PageResponse.clampPage(page), PageResponse.clampSize(size),
                principal.currentUser());
    }

    @PostMapping("/jobs")
    @ResponseStatus(HttpStatus.CREATED)
    RecruiterJobResponse create(@PathVariable UUID orgId, @Valid @RequestBody JobRequest request,
                                @AuthenticationPrincipal AuthenticatedUser principal) {
        return jobs.create(orgId, request, principal.currentUser());
    }

    @GetMapping("/jobs/{jobId}")
    RecruiterJobResponse get(@PathVariable UUID orgId, @PathVariable UUID jobId,
                             @AuthenticationPrincipal AuthenticatedUser principal) {
        return jobs.getOwn(orgId, jobId, principal.currentUser());
    }

    @PatchMapping("/jobs/{jobId}")
    RecruiterJobResponse update(@PathVariable UUID orgId, @PathVariable UUID jobId,
                                @Valid @RequestBody JobRequest request,
                                @AuthenticationPrincipal AuthenticatedUser principal) {
        return jobs.update(orgId, jobId, request, principal.currentUser());
    }

    @PostMapping("/jobs/{jobId}/publish")
    RecruiterJobResponse publish(@PathVariable UUID orgId, @PathVariable UUID jobId,
                                 @AuthenticationPrincipal AuthenticatedUser principal) {
        return jobs.publish(orgId, jobId, principal.currentUser());
    }

    @PostMapping("/jobs/{jobId}/close")
    RecruiterJobResponse close(@PathVariable UUID orgId, @PathVariable UUID jobId,
                               @AuthenticationPrincipal AuthenticatedUser principal) {
        return jobs.close(orgId, jobId, principal.currentUser());
    }

    @GetMapping("/jobs/{jobId}/applications")
    PageResponse<ApplicantSummaryResponse> applicants(@PathVariable UUID orgId, @PathVariable UUID jobId,
                                                      @RequestParam(required = false) ApplicationStatus status,
                                                      @RequestParam(required = false) Integer page,
                                                      @RequestParam(required = false) Integer size,
                                                      @AuthenticationPrincipal AuthenticatedUser principal) {
        return applications.listForJob(orgId, jobId, status, PageResponse.clampPage(page),
                PageResponse.clampSize(size), principal.currentUser());
    }

    @GetMapping("/applications/{applicationId}")
    RecruiterApplicationResponse application(@PathVariable UUID orgId, @PathVariable UUID applicationId,
                                             @AuthenticationPrincipal AuthenticatedUser principal) {
        return applications.getForOrganization(orgId, applicationId, principal.currentUser());
    }

    @PatchMapping("/applications/{applicationId}/status")
    RecruiterApplicationResponse changeStatus(@PathVariable UUID orgId, @PathVariable UUID applicationId,
                                              @Valid @RequestBody StatusChangeRequest request,
                                              @AuthenticationPrincipal AuthenticatedUser principal) {
        return applications.changeStatus(orgId, applicationId, request.status(), principal.currentUser());
    }

    @GetMapping("/applications/{applicationId}/cv")
    ResponseEntity<InputStreamResource> cv(@PathVariable UUID orgId, @PathVariable UUID applicationId,
                                           @AuthenticationPrincipal AuthenticatedUser principal) {
        return CvController.pdfAttachment(applications.openCv(orgId, applicationId, principal.currentUser()));
    }
}
