package com.campusbridge.recruitment;

import com.campusbridge.common.ApiException;
import com.campusbridge.common.PageResponse;
import com.campusbridge.identity.AuthenticatedUser;
import com.campusbridge.matching.dto.MatchResponse;
import com.campusbridge.recruitment.JobService.SearchRequest;
import com.campusbridge.recruitment.JobService.SortOrder;
import com.campusbridge.recruitment.dto.ApplicationDtos.ApplyRequest;
import com.campusbridge.recruitment.dto.ApplicationDtos.StudentApplicationResponse;
import com.campusbridge.recruitment.dto.JobDtos.PublicJobResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Job discovery, match explanations, applying and the student's application tracking. */
@RestController
public class JobController {

    private static final int MAX_TEXT = 100;
    private static final int MAX_SKILL_FILTERS = 10;

    private final JobService jobs;
    private final ApplicationService applications;

    public JobController(JobService jobs, ApplicationService applications) {
        this.jobs = jobs;
        this.applications = applications;
    }

    @GetMapping("/api/v1/jobs")
    PageResponse<PublicJobResponse> search(@RequestParam(required = false) String q,
                                           @RequestParam(name = "skill", required = false) List<String> skills,
                                           @RequestParam(required = false) EmploymentType type,
                                           @RequestParam(required = false) WorkMode mode,
                                           @RequestParam(required = false) ExperienceLevel level,
                                           @RequestParam(required = false) String location,
                                           @RequestParam(required = false) UUID organizationId,
                                           @RequestParam(required = false) Integer minMatch,
                                           @RequestParam(required = false) SortOrder sort,
                                           @RequestParam(required = false) Integer page,
                                           @RequestParam(required = false) Integer size,
                                           @AuthenticationPrincipal AuthenticatedUser principal) {
        if (minMatch != null && (minMatch < 0 || minMatch > 100)) {
            throw ApiException.badRequest("INVALID_FILTER", "minMatch must be between 0 and 100");
        }
        List<String> skillSlugs = skills == null ? List.of()
                : skills.stream().map(String::strip).filter(s -> !s.isEmpty()).distinct().toList();
        if (skillSlugs.size() > MAX_SKILL_FILTERS) {
            throw ApiException.badRequest("INVALID_FILTER", "Filter by at most " + MAX_SKILL_FILTERS + " skills");
        }
        return jobs.search(new SearchRequest(text(q), skillSlugs, type, mode, level, text(location), organizationId,
                minMatch, sort == null ? SortOrder.RECENT : sort, PageResponse.clampPage(page),
                PageResponse.clampSize(size)), principal.currentUser());
    }

    @GetMapping("/api/v1/jobs/{jobId}")
    PublicJobResponse get(@PathVariable UUID jobId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return jobs.getPublic(jobId, principal.currentUser());
    }

    @GetMapping("/api/v1/jobs/{jobId}/match")
    MatchResponse match(@PathVariable UUID jobId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return jobs.matchForStudent(jobId, principal.currentUser());
    }

    @PostMapping("/api/v1/jobs/{jobId}/applications")
    @ResponseStatus(HttpStatus.CREATED)
    StudentApplicationResponse apply(@PathVariable UUID jobId, @Valid @RequestBody ApplyRequest request,
                                     @AuthenticationPrincipal AuthenticatedUser principal) {
        return applications.apply(jobId, request.cvId(), principal.currentUser());
    }

    @GetMapping("/api/v1/students/me/applications")
    List<StudentApplicationResponse> myApplications(@AuthenticationPrincipal AuthenticatedUser principal) {
        return applications.listOwn(principal.currentUser());
    }

    @PostMapping("/api/v1/applications/{applicationId}/withdraw")
    StudentApplicationResponse withdraw(@PathVariable UUID applicationId,
                                        @AuthenticationPrincipal AuthenticatedUser principal) {
        return applications.withdraw(applicationId, principal.currentUser());
    }

    private static String text(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String stripped = value.strip();
        return stripped.length() > MAX_TEXT ? stripped.substring(0, MAX_TEXT) : stripped;
    }
}
