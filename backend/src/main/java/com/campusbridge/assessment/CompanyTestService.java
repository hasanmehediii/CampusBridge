package com.campusbridge.assessment;

import com.campusbridge.assessment.CompanyTestRepository.NewQuestion;
import com.campusbridge.assessment.CompanyTestRepository.TestRow;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyQuestionInput;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyResult;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyTestDetail;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyTestRequest;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyTestSummary;
import com.campusbridge.assessment.dto.CompanyTestDtos.CompanyQuestionView;
import com.campusbridge.common.ApiException;
import com.campusbridge.common.audit.AuditService;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.organization.OrganizationService;
import com.campusbridge.recruitment.ApplicationService;
import com.campusbridge.recruitment.ApplicationService.ApplicationRef;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Company tests for recruiters (docs/ARCHITECTURE.md section 6): draft, questions, publish, invitations and
 * results. Every call needs approved membership of {@code orgId}, and another organization's test or application
 * is reported as not found.
 *
 * <ul>
 *   <li>Company tests are multiple choice only while the code judge is disabled.</li>
 *   <li>Publishing freezes the test: a published test is never edited.</li>
 *   <li>An invitation is tied to one of the organization's applications and moves it to INVITED in the same
 *       transaction. Inviting the same candidate again returns the existing invitation.</li>
 *   <li>Results never create verified evidence.</li>
 * </ul>
 */
@Service
public class CompanyTestService {

    static final Duration MAX_INVITATION_WINDOW = Duration.ofDays(30);

    private final CompanyTestRepository repository;
    private final OrganizationService organizations;
    private final ApplicationService applications;
    private final AuditService audit;
    private final Clock clock;

    public CompanyTestService(CompanyTestRepository repository, OrganizationService organizations,
                              ApplicationService applications, AuditService audit, Clock clock) {
        this.repository = repository;
        this.organizations = organizations;
        this.applications = applications;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CompanyTestSummary> list(UUID orgId, CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        return repository.findAll(orgId);
    }

    @Transactional(readOnly = true)
    public CompanyTestDetail get(UUID orgId, UUID testId, CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        return detail(require(orgId, testId));
    }

    @Transactional
    public CompanyTestDetail create(UUID orgId, CompanyTestRequest request, CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        UUID skillId = skillId(request.skill());
        UUID id = UUID.randomUUID();
        repository.insert(id, orgId, request.title().strip(), description(request), skillId,
                request.durationMinutes() * 60, request.passPercent(), user.id(), clock.instant());
        audit.record(user.id(), "COMPANY_TEST_CREATED", "ASSESSMENT", id, request.title().strip());
        return detail(require(orgId, id));
    }

    @Transactional
    public CompanyTestDetail update(UUID orgId, UUID testId, CompanyTestRequest request, CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        TestRow test = lockDraft(orgId, testId);
        repository.update(test.id(), request.title().strip(), description(request), skillId(request.skill()),
                request.durationMinutes() * 60, request.passPercent(), clock.instant());
        return detail(require(orgId, testId));
    }

    @Transactional
    public CompanyTestDetail replaceQuestions(UUID orgId, UUID testId, List<CompanyQuestionInput> questions,
                                              CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        TestRow test = lockDraft(orgId, testId);
        List<NewQuestion> rows = questions.stream().map(CompanyTestService::toNewQuestion).toList();
        repository.replaceQuestions(test.id(), orgId, test.skillId(), rows, clock.instant());
        return detail(require(orgId, testId));
    }

    /** Freezes the test. Publishing again returns the published test. */
    @Transactional
    public CompanyTestDetail publish(UUID orgId, UUID testId, CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        TestRow test = repository.lock(orgId, testId).orElseThrow(() -> ApiException.notFound("Test"));
        if (test.draft()) {
            if (repository.questionCount(testId) == 0) {
                throw ApiException.conflict("TEST_HAS_NO_QUESTIONS", "Add at least one question before publishing");
            }
            repository.publish(testId, clock.instant());
            audit.record(user.id(), "COMPANY_TEST_PUBLISHED", "ASSESSMENT", testId, test.title());
        }
        return detail(require(orgId, testId));
    }

    /**
     * Invites the applicants of these applications. All or nothing: if one application cannot be invited (another
     * organization's, withdrawn, decided), nobody is invited.
     */
    @Transactional
    public List<CompanyResult> invite(UUID orgId, UUID testId, List<UUID> applicationIds, Instant expiresAt,
                                      CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        TestRow test = repository.lock(orgId, testId).orElseThrow(() -> ApiException.notFound("Test"));
        if (!"PUBLISHED".equals(test.status())) {
            throw ApiException.conflict("TEST_NOT_PUBLISHED", "Publish the test before inviting candidates");
        }
        Instant now = clock.instant();
        if (!expiresAt.isAfter(now) || expiresAt.isAfter(now.plus(MAX_INVITATION_WINDOW))) {
            throw ApiException.badRequest("INVALID_EXPIRY", "Choose an expiry within the next 30 days");
        }
        Set<UUID> invited = new LinkedHashSet<>();
        for (UUID applicationId : new LinkedHashSet<>(applicationIds)) {
            ApplicationRef application = applications.requireForInvitation(orgId, applicationId, user);
            if (repository.invitationId(testId, application.studentId()).isEmpty()) {
                UUID id = UUID.randomUUID();
                repository.insertInvitation(id, testId, application.studentId(), application.id(), user.id(),
                        expiresAt, now);
                applications.recordInvitation(application.id(), user.id());
                audit.record(user.id(), "CANDIDATE_INVITED", "ASSESSMENT_INVITATION", id, test.title());
            }
            invited.add(application.studentId());
        }
        return repository.results(testId, now).stream().filter(r -> invited.contains(r.studentId())).toList();
    }

    @Transactional(readOnly = true)
    public List<CompanyResult> results(UUID orgId, UUID testId, CurrentUser user) {
        organizations.requireApprovedMember(orgId, user);
        require(orgId, testId);
        return repository.results(testId, clock.instant());
    }

    /** The organization's invitations for one of its applications, for the applicant page. */
    @Transactional(readOnly = true)
    public List<CompanyResult> resultsOfApplication(UUID orgId, UUID applicationId, CurrentUser user) {
        applications.requireForInvitation(orgId, applicationId, user);
        return repository.resultsOfApplication(orgId, applicationId, clock.instant());
    }

    // ---- Internals --------------------------------------------------------------------------------------------

    private static NewQuestion toNewQuestion(CompanyQuestionInput q) {
        if (q.correctOption() >= q.options().size()) {
            throw ApiException.badRequest("INVALID_CORRECT_OPTION", "The correct option must be one of the options");
        }
        List<String> options = q.options().stream().map(String::strip).toList();
        if (Set.copyOf(options).size() != options.size()) {
            throw ApiException.badRequest("DUPLICATE_OPTION", "Each option of a question must be different");
        }
        return new NewQuestion(q.promptMarkdown().strip(), options,
                CompanyTestRepository.optionKey(q.correctOption()), q.points());
    }

    private CompanyTestDetail detail(TestRow test) {
        List<CompanyQuestionView> questions = repository.questionsWithKeys(test.id());
        int total = questions.stream().mapToInt(CompanyQuestionView::points).sum();
        return new CompanyTestDetail(test.id(), test.title(), test.description(), test.skill(), test.status(),
                test.durationSeconds(), test.passPercent(), questions.size(), total, test.createdAt(),
                test.publishedAt(), questions);
    }

    private TestRow require(UUID orgId, UUID testId) {
        return repository.find(orgId, testId).orElseThrow(() -> ApiException.notFound("Test"));
    }

    private TestRow lockDraft(UUID orgId, UUID testId) {
        TestRow test = repository.lock(orgId, testId).orElseThrow(() -> ApiException.notFound("Test"));
        if (!test.draft()) {
            throw ApiException.conflict("TEST_PUBLISHED", "A published test cannot be changed");
        }
        return test;
    }

    private UUID skillId(String slug) {
        return repository.skillId(slug.strip())
                .orElseThrow(() -> ApiException.badRequest("UNKNOWN_SKILL", "Choose one of the listed skills"));
    }

    private static String description(CompanyTestRequest request) {
        return request.descriptionMarkdown() == null ? "" : request.descriptionMarkdown().strip();
    }
}
