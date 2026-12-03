package com.campusbridge.recruitment;

import com.campusbridge.common.ApiException;
import com.campusbridge.common.PageResponse;
import com.campusbridge.common.audit.AuditService;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.learning.SkillCatalogService;
import com.campusbridge.learning.SkillCatalogService.Skill;
import com.campusbridge.matching.MatchCalculator.Requirement;
import com.campusbridge.matching.MatchResult;
import com.campusbridge.matching.MatchService;
import com.campusbridge.matching.dto.MatchResponse;
import com.campusbridge.organization.OrganizationService;
import com.campusbridge.recruitment.PublicJobQueries.Criteria;
import com.campusbridge.recruitment.PublicJobQueries.VisibleJob;
import com.campusbridge.recruitment.dto.JobDtos.JobRequest;
import com.campusbridge.recruitment.dto.JobDtos.JobSkillRequest;
import com.campusbridge.recruitment.dto.JobDtos.JobSkillResponse;
import com.campusbridge.recruitment.dto.JobDtos.MatchSummary;
import com.campusbridge.recruitment.dto.JobDtos.PublicJobResponse;
import com.campusbridge.recruitment.dto.JobDtos.RecruiterJobResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Job CRUD for approved organization members, and job discovery for signed-in users. Recruiters reach only their
 * own organization's jobs; other organizations' jobs are 404. Students see published jobs of approved
 * organizations before the deadline.
 */
@Service
public class JobService {

    public enum SortOrder {
        RECENT,
        DEADLINE,
        MATCH
    }

    /** Student and public search filters. {@code minMatch} applies to students only. */
    public record SearchRequest(String text, List<String> skills, EmploymentType type, WorkMode mode,
                                ExperienceLevel level, String location, UUID organizationId, Integer minMatch,
                                SortOrder sort, int page, int size) {
    }

    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final PublicJobQueries publicJobs;
    private final OrganizationService organizations;
    private final SkillCatalogService skills;
    private final MatchService matching;
    private final AuditService audit;
    private final Clock clock;

    public JobService(JobRepository jobs, ApplicationRepository applications, PublicJobQueries publicJobs,
                      OrganizationService organizations, SkillCatalogService skills, MatchService matching,
                      AuditService audit, Clock clock) {
        this.jobs = jobs;
        this.applications = applications;
        this.publicJobs = publicJobs;
        this.organizations = organizations;
        this.skills = skills;
        this.matching = matching;
        this.audit = audit;
        this.clock = clock;
    }

    // ---- Recruiter: own organization's jobs -------------------------------------------------------------------

    @Transactional
    public RecruiterJobResponse create(UUID orgId, JobRequest request, CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        Instant now = clock.instant();
        Job job = jobs.save(new Job(orgId, user.id(), details(request, now), jobSkills(request.skills()), now));
        audit.record(user.id(), "JOB_CREATED", "JOB", job.getId(), null);
        return toRecruiterResponse(job);
    }

    @Transactional
    public RecruiterJobResponse update(UUID orgId, UUID jobId, JobRequest request, CurrentUser user) {
        Job job = requireOwnJob(orgId, jobId, user);
        if (job.getStatus() == JobStatus.CLOSED) {
            throw ApiException.conflict("JOB_CLOSED", "A closed job cannot be edited");
        }
        Instant now = clock.instant();
        job.apply(details(request, now), jobSkills(request.skills()), now);
        jobs.flush();
        audit.record(user.id(), "JOB_UPDATED", "JOB", jobId, null);
        return toRecruiterResponse(job);
    }

    /** DRAFT → PUBLISHED. Repeating it on a published job returns the job unchanged. */
    @Transactional
    public RecruiterJobResponse publish(UUID orgId, UUID jobId, CurrentUser user) {
        Job job = requireOwnJob(orgId, jobId, user);
        if (job.getStatus() == JobStatus.PUBLISHED) {
            return toRecruiterResponse(job);
        }
        if (job.getStatus() == JobStatus.CLOSED) {
            throw ApiException.conflict("INVALID_TRANSITION", "A closed job cannot be published again");
        }
        Instant now = clock.instant();
        if (!job.getDeadline().isAfter(now)) {
            throw ApiException.conflict("DEADLINE_PASSED", "Move the application deadline into the future first");
        }
        job.publish(now);
        jobs.flush();
        audit.record(user.id(), "JOB_PUBLISHED", "JOB", jobId, null);
        return toRecruiterResponse(job);
    }

    /** Stops new applications. Existing applications keep their status. Repeating it is harmless. */
    @Transactional
    public RecruiterJobResponse close(UUID orgId, UUID jobId, CurrentUser user) {
        Job job = requireOwnJob(orgId, jobId, user);
        if (job.getStatus() != JobStatus.CLOSED) {
            job.close(clock.instant());
            jobs.flush();
            audit.record(user.id(), "JOB_CLOSED", "JOB", jobId, null);
        }
        return toRecruiterResponse(job);
    }

    @Transactional(readOnly = true)
    public RecruiterJobResponse getOwn(UUID orgId, UUID jobId, CurrentUser user) {
        return toRecruiterResponse(requireOwnJob(orgId, jobId, user));
    }

    @Transactional(readOnly = true)
    public PageResponse<RecruiterJobResponse> listOwn(UUID orgId, JobStatus status, int page, int size,
                                                      CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by("id")));
        Page<Job> result = status == null ? jobs.findByOrgId(orgId, pageable)
                : jobs.findByOrgIdAndStatus(orgId, status, pageable);
        Map<UUID, Long> counts = applicationCounts(result.getContent().stream().map(Job::getId).toList());
        Map<UUID, Skill> catalog = skillsOf(result.getContent());
        return PageResponse.of(result, job -> toRecruiterResponse(job, catalog,
                counts.getOrDefault(job.getId(), 0L)));
    }

    /** The job if it belongs to this approved organization and the user is a member. Otherwise 404/403. */
    @Transactional(readOnly = true)
    public Job requireOwnJob(UUID orgId, UUID jobId, CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        return jobs.findByIdAndOrgId(jobId, orgId).orElseThrow(() -> ApiException.notFound("Job"));
    }

    // ---- Students and other signed-in users: published jobs ---------------------------------------------------

    @Transactional(readOnly = true)
    public PageResponse<PublicJobResponse> search(SearchRequest request, CurrentUser user) {
        boolean student = user.is(Role.STUDENT);
        if (!student && (request.minMatch() != null || request.sort() == SortOrder.MATCH)) {
            throw ApiException.badRequest("MATCH_STUDENTS_ONLY", "Match filters are available to students only");
        }
        Instant now = clock.instant();
        List<VisibleJob> visible = publicJobs.search(new Criteria(request.text(), request.skills(), request.type(),
                request.mode(), request.level(), request.location(), request.organizationId()), now);
        Map<UUID, Job> byId = jobs.findAllById(visible.stream().map(VisibleJob::jobId).toList()).stream()
                .collect(Collectors.toMap(Job::getId, Function.identity()));
        Map<UUID, Skill> catalog = skillsOf(byId.values());

        Map<UUID, MatchResult> matches = Map.of();
        Map<UUID, Application> applied = Map.of();
        if (student) {
            Map<UUID, List<Requirement>> requirements = new LinkedHashMap<>();
            byId.values().forEach(job -> requirements.put(job.getId(), requirements(job, catalog)));
            matches = matching.matchAll(user.id(), requirements);
            applied = applications.findByStudentIdAndJobIdIn(user.id(), byId.keySet()).stream()
                    .collect(Collectors.toMap(Application::getJobId, Function.identity()));
        }

        List<PublicJobResponse> rows = new ArrayList<>();
        for (VisibleJob v : visible) {
            Job job = byId.get(v.jobId());
            MatchResult match = matches.get(job.getId());
            if (request.minMatch() != null && (match == null || !match.available()
                    || match.score() < request.minMatch())) {
                continue;
            }
            rows.add(toPublicResponse(job, v, catalog, match, applied.get(job.getId())));
        }
        rows.sort(switch (request.sort()) {
            case RECENT -> Comparator.comparing(PublicJobResponse::publishedAt).reversed();
            case DEADLINE -> Comparator.comparing(PublicJobResponse::deadline);
            case MATCH -> Comparator.comparing((PublicJobResponse r) -> r.match() == null || r.match().score() == null
                            ? -1 : r.match().score()).reversed()
                    .thenComparing(Comparator.comparing(PublicJobResponse::publishedAt).reversed());
        });
        int from = Math.min(request.page() * request.size(), rows.size());
        int to = Math.min(from + request.size(), rows.size());
        return new PageResponse<>(List.copyOf(rows.subList(from, to)), request.page(), request.size(), rows.size());
    }

    @Transactional(readOnly = true)
    public PublicJobResponse getPublic(UUID jobId, CurrentUser user) {
        VisibleJob v = publicJobs.findVisible(jobId, clock.instant()).orElseThrow(() -> ApiException.notFound("Job"));
        Job job = jobs.findById(jobId).orElseThrow(() -> ApiException.notFound("Job"));
        Map<UUID, Skill> catalog = skillsOf(List.of(job));
        if (!user.is(Role.STUDENT)) {
            return toPublicResponse(job, v, catalog, null, null);
        }
        MatchResult match = matching.match(user.id(), requirements(job, catalog));
        Application application = applications.findByJobIdAndStudentId(jobId, user.id()).orElse(null);
        return toPublicResponse(job, v, catalog, match, application);
    }

    @Transactional(readOnly = true)
    public MatchResponse matchForStudent(UUID jobId, CurrentUser user) {
        if (!user.is(Role.STUDENT)) {
            throw ApiException.forbidden("Job matches are calculated for students");
        }
        publicJobs.findVisible(jobId, clock.instant()).orElseThrow(() -> ApiException.notFound("Job"));
        Job job = jobs.findById(jobId).orElseThrow(() -> ApiException.notFound("Job"));
        return MatchResponse.from(jobId, matching.match(user.id(), requirements(job, skillsOf(List.of(job)))));
    }

    // ---- Shared with ApplicationService -----------------------------------------------------------------------

    boolean organizationApproved(Job job) {
        return organizations.isApproved(job.getOrgId());
    }

    RequirementSnapshot snapshot(Job job) {
        Map<UUID, Skill> catalog = skillsOf(List.of(job));
        String orgName = publicJobs.organizationName(job.getOrgId()).orElse("");
        List<RequirementSnapshot.SkillRequirement> reqs = job.getSkills().stream()
                .map(s -> {
                    Skill skill = catalog.get(s.getSkillId());
                    return new RequirementSnapshot.SkillRequirement(s.getSkillId(), skill.slug(), skill.name(),
                            s.isRequired(), s.getMinLevel());
                })
                .sorted(SNAPSHOT_ORDER)
                .toList();
        return new RequirementSnapshot(job.getId(), job.getTitle(), job.getOrgId(), orgName, job.getDeadline(), reqs);
    }

    static List<Requirement> requirements(RequirementSnapshot snapshot) {
        return snapshot.skills().stream()
                .map(s -> new Requirement(s.skillId(), s.slug(), s.name(), s.required(), s.minLevel()))
                .toList();
    }

    // ---- Mapping and validation ------------------------------------------------------------------------------

    private static final Comparator<RequirementSnapshot.SkillRequirement> SNAPSHOT_ORDER =
            Comparator.comparing((RequirementSnapshot.SkillRequirement s) -> !s.required())
                    .thenComparing(RequirementSnapshot.SkillRequirement::name);

    private Job.JobDetails details(JobRequest r, Instant now) {
        if (!r.deadline().isAfter(now)) {
            throw ApiException.badRequest("DEADLINE_IN_PAST", "The application deadline must be in the future");
        }
        if (r.salaryMin() != null && r.salaryMax() != null && r.salaryMax() < r.salaryMin()) {
            throw ApiException.badRequest("INVALID_SALARY_RANGE",
                    "The maximum salary must be at least the minimum salary");
        }
        return new Job.JobDetails(r.title().strip(), r.description().strip(), r.employmentType(),
                r.experienceLevel(), r.workMode(), r.location().strip(), r.salaryMin(), r.salaryMax(), r.deadline());
    }

    private List<JobSkill> jobSkills(List<JobSkillRequest> requested) {
        Set<UUID> ids = new HashSet<>();
        for (JobSkillRequest s : requested) {
            if (!ids.add(s.skillId())) {
                throw ApiException.badRequest("DUPLICATE_SKILL", "Each skill can be listed once");
            }
        }
        if (!skills.byIds(ids).keySet().containsAll(ids)) {
            throw ApiException.badRequest("UNKNOWN_SKILL", "One or more skills do not exist");
        }
        return requested.stream().map(s -> new JobSkill(s.skillId(), s.required(), s.minLevel())).toList();
    }

    private Map<UUID, Skill> skillsOf(java.util.Collection<Job> list) {
        return skills.byIds(list.stream().flatMap(j -> j.getSkills().stream()).map(JobSkill::getSkillId)
                .collect(Collectors.toSet()));
    }

    private Map<UUID, Long> applicationCounts(List<UUID> jobIds) {
        if (jobIds.isEmpty()) {
            return Map.of();
        }
        return applications.countByJobIds(jobIds).stream().collect(Collectors.toMap(
                ApplicationRepository.JobApplicationCount::getJobId,
                ApplicationRepository.JobApplicationCount::getTotal));
    }

    private static List<JobSkillResponse> skillResponses(Job job, Map<UUID, Skill> catalog) {
        return job.getSkills().stream()
                .map(s -> {
                    Skill skill = catalog.get(s.getSkillId());
                    return new JobSkillResponse(s.getSkillId(), skill.slug(), skill.name(), s.isRequired(),
                            s.getMinLevel());
                })
                .sorted(Comparator.comparing((JobSkillResponse s) -> !s.required()).thenComparing(JobSkillResponse::name))
                .toList();
    }

    private static List<Requirement> requirements(Job job, Map<UUID, Skill> catalog) {
        return skillResponses(job, catalog).stream()
                .map(s -> new Requirement(s.skillId(), s.slug(), s.name(), s.required(), s.minLevel()))
                .toList();
    }

    private RecruiterJobResponse toRecruiterResponse(Job job) {
        long count = applicationCounts(List.of(job.getId())).getOrDefault(job.getId(), 0L);
        return toRecruiterResponse(job, skillsOf(List.of(job)), count);
    }

    private static RecruiterJobResponse toRecruiterResponse(Job job, Map<UUID, Skill> catalog, long count) {
        return new RecruiterJobResponse(job.getId(), job.getOrgId(), job.getTitle(), job.getDescription(),
                job.getEmploymentType(), job.getExperienceLevel(), job.getWorkMode(), job.getLocation(),
                job.getSalaryMin(), job.getSalaryMax(), job.getDeadline(), job.getStatus(), job.getPublishedAt(),
                job.getCreatedAt(), job.getUpdatedAt(), skillResponses(job, catalog), count);
    }

    private static PublicJobResponse toPublicResponse(Job job, VisibleJob v, Map<UUID, Skill> catalog,
                                                      MatchResult match, Application application) {
        return new PublicJobResponse(job.getId(), job.getOrgId(), v.organizationName(), v.organizationWebsite(),
                job.getTitle(), job.getDescription(), job.getEmploymentType(), job.getExperienceLevel(),
                job.getWorkMode(), job.getLocation(), job.getSalaryMin(), job.getSalaryMax(), job.getDeadline(),
                job.getPublishedAt(), skillResponses(job, catalog),
                match == null ? null : new MatchSummary(match.available(), match.score()),
                application == null ? null : application.getId(),
                application == null ? null : application.getStatus());
    }

    static void requireStudent(CurrentUser user) {
        if (!user.is(Role.STUDENT)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only students can do this");
        }
    }
}
