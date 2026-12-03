package com.campusbridge.recruitment;

import com.campusbridge.common.ApiException;
import com.campusbridge.common.PageResponse;
import com.campusbridge.common.audit.AuditService;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.IdentityService;
import com.campusbridge.identity.IdentityService.UserSummary;
import com.campusbridge.matching.MatchResult;
import com.campusbridge.matching.MatchService;
import com.campusbridge.matching.dto.MatchResponse;
import com.campusbridge.profile.CvService;
import com.campusbridge.profile.CvService.CvDownload;
import com.campusbridge.profile.ProfileService;
import com.campusbridge.recruitment.dto.ApplicationDtos.Actor;
import com.campusbridge.recruitment.dto.ApplicationDtos.ApplicantSummaryResponse;
import com.campusbridge.recruitment.dto.ApplicationDtos.ApplicationEventResponse;
import com.campusbridge.recruitment.dto.ApplicationDtos.RecruiterApplicationResponse;
import com.campusbridge.recruitment.dto.ApplicationDtos.StudentApplicationResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Applications and their status history. Students apply once per job with one of their own CVs; the CV reference
 * and job requirements are frozen in the application. Recruiters see only applications to their own
 * organization's jobs and make the final decisions by hand. Invitation and assessment events come from the
 * assessment module through {@link #recordInvitation} and {@link #recordAssessed}.
 */
@Service
public class ApplicationService {

    /** What the assessment module needs to check invitation eligibility. */
    public record ApplicationRef(UUID id, UUID jobId, UUID organizationId, UUID studentId, ApplicationStatus status) {
    }

    private final ApplicationRepository applications;
    private final ApplicationEventRepository events;
    private final JobRepository jobs;
    private final JobService jobService;
    private final CvService cvs;
    private final ProfileService profiles;
    private final IdentityService identity;
    private final MatchService matching;
    private final AuditService audit;
    private final Clock clock;

    public ApplicationService(ApplicationRepository applications, ApplicationEventRepository events,
                              JobRepository jobs, JobService jobService, CvService cvs, ProfileService profiles,
                              IdentityService identity, MatchService matching, AuditService audit, Clock clock) {
        this.applications = applications;
        this.events = events;
        this.jobs = jobs;
        this.jobService = jobService;
        this.cvs = cvs;
        this.profiles = profiles;
        this.identity = identity;
        this.matching = matching;
        this.audit = audit;
        this.clock = clock;
    }

    // ---- Students ---------------------------------------------------------------------------------------------

    /**
     * Applies once. Any match score may apply. A second attempt gets 409 {@code ALREADY_APPLIED} and never creates
     * a second row, also under concurrent requests (unique job/student constraint).
     */
    @Transactional
    public StudentApplicationResponse apply(UUID jobId, UUID cvId, CurrentUser user) {
        JobService.requireStudent(user);
        Job job = jobs.findById(jobId).orElseThrow(() -> ApiException.notFound("Job"));
        if (job.getStatus() == JobStatus.DRAFT || !jobService.organizationApproved(job)) {
            // Drafts and jobs of unapproved organizations are invisible to students.
            throw ApiException.notFound("Job");
        }
        if (!job.acceptsApplicationsAt(clock.instant())) {
            throw ApiException.conflict("JOB_NOT_OPEN", "This job is no longer accepting applications");
        }
        if (applications.findByJobIdAndStudentId(jobId, user.id()).isPresent()) {
            throw alreadyApplied();
        }
        cvs.requireOwnedBy(cvId, user.id());

        Instant now = clock.instant();
        Application application = new Application(jobId, user.id(), cvId, jobService.snapshot(job), now);
        try {
            applications.saveAndFlush(application);
        } catch (DataIntegrityViolationException e) {
            throw alreadyApplied();
        }
        events.save(new ApplicationEvent(application.getId(), user.id(), null, ApplicationStatus.APPLIED, now));
        audit.record(user.id(), "APPLICATION_SUBMITTED", "APPLICATION", application.getId(), null);
        return toStudentResponse(application, eventsOf(List.of(application.getId())));
    }

    @Transactional(readOnly = true)
    public List<StudentApplicationResponse> listOwn(CurrentUser user) {
        JobService.requireStudent(user);
        List<Application> own = applications.findByStudentIdOrderByCreatedAtDesc(user.id());
        Map<UUID, List<ApplicationEvent>> history = eventsOf(own.stream().map(Application::getId).toList());
        return own.stream().map(a -> toStudentResponse(a, history)).toList();
    }

    /** Withdraws from any nonterminal status. Withdrawing twice returns the withdrawn application. */
    @Transactional
    public StudentApplicationResponse withdraw(UUID applicationId, CurrentUser user) {
        JobService.requireStudent(user);
        Application application = applications.findById(applicationId)
                .filter(a -> a.getStudentId().equals(user.id()))
                .orElseThrow(() -> ApiException.notFound("Application"));
        if (application.getStatus() != ApplicationStatus.WITHDRAWN) {
            transition(application, ApplicationStatus.WITHDRAWN, user.id());
        }
        return toStudentResponse(application, eventsOf(List.of(applicationId)));
    }

    // ---- Recruiters -------------------------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public PageResponse<ApplicantSummaryResponse> listForJob(UUID orgId, UUID jobId, ApplicationStatus status,
                                                             int page, int size, CurrentUser user) {
        jobService.requireOwnJob(orgId, jobId, user);
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "createdAt").and(Sort.by("id")));
        Page<Application> result = status == null ? applications.findByJobId(jobId, pageable)
                : applications.findByJobIdAndStatus(jobId, status, pageable);
        Map<UUID, UserSummary> students = identity.getAll(
                result.getContent().stream().map(Application::getStudentId).toList());
        return PageResponse.of(result, a -> {
            MatchResult match = matching.match(a.getStudentId(), JobService.requirements(a.getRequirementSnapshot()));
            UserSummary student = students.get(a.getStudentId());
            return new ApplicantSummaryResponse(a.getId(), a.getStudentId(),
                    student == null ? "" : student.displayName(), a.getStatus(), a.getCreatedAt(), a.getUpdatedAt(),
                    match.available(), match.score());
        });
    }

    @Transactional(readOnly = true)
    public RecruiterApplicationResponse getForOrganization(UUID orgId, UUID applicationId, CurrentUser user) {
        return toRecruiterResponse(requireOrgApplication(orgId, applicationId, user));
    }

    /** Recruiter decisions: SHORTLISTED, OFFERED or REJECTED along the allowed transitions. */
    @Transactional
    public RecruiterApplicationResponse changeStatus(UUID orgId, UUID applicationId, ApplicationStatus target,
                                                     CurrentUser user) {
        Application application = requireOrgApplication(orgId, applicationId, user);
        if (!ApplicationStatus.RECRUITER_DECISIONS.contains(target)) {
            throw ApiException.badRequest("INVALID_STATUS",
                    "Recruiters can set SHORTLISTED, OFFERED or REJECTED. Invitations come from assessments");
        }
        if (application.getStatus() != target) {
            transition(application, target, user.id());
        }
        return toRecruiterResponse(application);
    }

    /** The CV snapshot of this application, for members of the job's approved organization only. */
    @Transactional(readOnly = true)
    public CvDownload openCv(UUID orgId, UUID applicationId, CurrentUser user) {
        Application application = requireOrgApplication(orgId, applicationId, user);
        return cvs.openForApplication(application.getCvFileId());
    }

    // ---- Assessment module ------------------------------------------------------------------------------------

    /**
     * For the assessment module: the application if the recruiter may invite its applicant, that is, the
     * application belongs to one of this approved organization's jobs. Otherwise 404.
     */
    @Transactional(readOnly = true)
    public ApplicationRef requireForInvitation(UUID orgId, UUID applicationId, CurrentUser recruiter) {
        Application a = requireOrgApplication(orgId, applicationId, recruiter);
        return new ApplicationRef(a.getId(), a.getJobId(), orgId, a.getStudentId(), a.getStatus());
    }

    /**
     * For the assessment module, inside the transaction that creates the invitation. APPLIED or SHORTLISTED →
     * INVITED. Already INVITED is a no-op, so retries are safe. Other statuses are 409.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public ApplicationStatus recordInvitation(UUID applicationId, UUID actorId) {
        Application application = applications.findById(applicationId)
                .orElseThrow(() -> ApiException.notFound("Application"));
        if (application.getStatus() != ApplicationStatus.INVITED) {
            transition(application, ApplicationStatus.INVITED, actorId);
        }
        return application.getStatus();
    }

    /**
     * For the assessment module, after an invited attempt is graded. INVITED → ASSESSED. In any other status (for
     * example a recruiter already decided, or a retry) nothing changes, so grading never fails because of it.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public ApplicationStatus recordAssessed(UUID applicationId, UUID actorId) {
        Application application = applications.findById(applicationId)
                .orElseThrow(() -> ApiException.notFound("Application"));
        if (application.getStatus() == ApplicationStatus.INVITED) {
            transition(application, ApplicationStatus.ASSESSED, actorId);
        }
        return application.getStatus();
    }

    // ---- Internals --------------------------------------------------------------------------------------------

    private void transition(Application application, ApplicationStatus target, UUID actorId) {
        ApplicationStatus from = application.getStatus();
        if (!from.canMoveTo(target)) {
            throw ApiException.conflict("INVALID_TRANSITION", "Cannot change status from " + from + " to " + target);
        }
        Instant now = clock.instant();
        application.moveTo(target, now);
        applications.flush();
        events.save(new ApplicationEvent(application.getId(), actorId, from, target, now));
        audit.record(actorId, "APPLICATION_STATUS_CHANGED", "APPLICATION", application.getId(), from + "->" + target);
    }

    private Application requireOrgApplication(UUID orgId, UUID applicationId, CurrentUser user) {
        Application application = applications.findById(applicationId)
                .orElseThrow(() -> ApiException.notFound("Application"));
        // Checks approved membership and that the job belongs to orgId; another organization's job is a 404.
        jobService.requireOwnJob(orgId, application.getJobId(), user);
        return application;
    }

    private Map<UUID, List<ApplicationEvent>> eventsOf(Collection<UUID> applicationIds) {
        if (applicationIds.isEmpty()) {
            return Map.of();
        }
        return events.findByApplicationIdInOrderByCreatedAtAsc(applicationIds).stream()
                .collect(Collectors.groupingBy(ApplicationEvent::getApplicationId));
    }

    private static List<ApplicationEventResponse> eventResponses(Application a, Map<UUID, List<ApplicationEvent>> all) {
        return all.getOrDefault(a.getId(), List.of()).stream()
                .map(e -> new ApplicationEventResponse(e.getFromStatus(), e.getToStatus(),
                        e.getActorId().equals(a.getStudentId()) ? Actor.APPLICANT : Actor.ORGANIZATION,
                        e.getCreatedAt()))
                .toList();
    }

    private static StudentApplicationResponse toStudentResponse(Application a, Map<UUID, List<ApplicationEvent>> all) {
        RequirementSnapshot s = a.getRequirementSnapshot();
        return new StudentApplicationResponse(a.getId(), a.getJobId(), s.jobTitle(), s.organizationId(),
                s.organizationName(), a.getStatus(), a.getCreatedAt(), a.getUpdatedAt(), a.getCvFileId(),
                a.getStatus().canMoveTo(ApplicationStatus.WITHDRAWN), eventResponses(a, all));
    }

    private RecruiterApplicationResponse toRecruiterResponse(Application a) {
        RequirementSnapshot snapshot = a.getRequirementSnapshot();
        MatchResult match = matching.match(a.getStudentId(), JobService.requirements(snapshot));
        List<ApplicationStatus> allowed = Arrays.stream(ApplicationStatus.values())
                .filter(ApplicationStatus.RECRUITER_DECISIONS::contains)
                .filter(a.getStatus()::canMoveTo)
                .toList();
        return new RecruiterApplicationResponse(a.getId(), a.getJobId(), snapshot.jobTitle(), a.getStatus(),
                a.getCreatedAt(), a.getUpdatedAt(), profiles.applicantView(a.getStudentId()),
                MatchResponse.from(a.getJobId(), match), snapshot, eventResponses(a, eventsOf(List.of(a.getId()))),
                allowed);
    }

    private static ApiException alreadyApplied() {
        return ApiException.conflict("ALREADY_APPLIED", "You have already applied to this job");
    }
}
