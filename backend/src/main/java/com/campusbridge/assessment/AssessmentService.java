package com.campusbridge.assessment;

import com.campusbridge.assessment.AssessmentRepository.AssessmentRow;
import com.campusbridge.assessment.AssessmentRepository.AttemptRow;
import com.campusbridge.assessment.AssessmentRepository.GradingRow;
import com.campusbridge.assessment.CompanyTestRepository.InvitationRow;
import com.campusbridge.assessment.dto.AssessmentDtos.AssessmentDetail;
import com.campusbridge.assessment.dto.AssessmentDtos.AssessmentRef;
import com.campusbridge.assessment.dto.AssessmentDtos.AssessmentSummary;
import com.campusbridge.assessment.dto.AssessmentDtos.AttemptQuestion;
import com.campusbridge.assessment.dto.AssessmentDtos.AttemptResult;
import com.campusbridge.assessment.dto.AssessmentDtos.AttemptView;
import com.campusbridge.assessment.dto.AssessmentDtos.EvidenceItem;
import com.campusbridge.assessment.dto.AssessmentDtos.EvidenceRef;
import com.campusbridge.assessment.dto.AssessmentDtos.OptionView;
import com.campusbridge.assessment.dto.AssessmentDtos.SavedAnswer;
import com.campusbridge.assessment.dto.AssessmentDtos.StudentStanding;
import com.campusbridge.assessment.dto.CompanyTestDtos.StudentInvitation;
import com.campusbridge.common.ApiException;
import com.campusbridge.common.audit.AuditService;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.judge.JudgePort;
import com.campusbridge.profile.StudentSkillService;
import com.campusbridge.recruitment.ApplicationService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

/**
 * Tests for students: start, save, submit, expiry, grading and verified evidence (docs/ARCHITECTURE.md section 6).
 * Platform tests are open to every student. Company tests are visible only with an invitation, allow one attempt,
 * never create evidence, and move the application to ASSESSED once graded.
 *
 * <ul>
 *   <li>The server sets the deadline from the injected {@link Clock}. Saves at or after the deadline are 409
 *       {@code ATTEMPT_EXPIRED}; only answers saved before it are graded.</li>
 *   <li>Starting again returns the open attempt. Submitting again returns the existing result.</li>
 *   <li>The attempt row is locked while saving or grading, and a pass writes {@code skill_evidence} and raises the
 *       verified level in the same transaction.</li>
 *   <li>A passed platform test cannot be retaken. A failed one can be retaken after the configured cooldown.</li>
 *   <li>A company invitation must be started before it expires, and gives exactly one attempt.</li>
 *   <li>Another student's attempt is reported as not found.</li>
 * </ul>
 */
@Service
public class AssessmentService {

    private final AssessmentRepository repository;
    private final CompanyTestRepository company;
    private final GradingService grading;
    private final StudentSkillService skills;
    private final ApplicationService applications;
    private final JudgePort judge;
    private final AuditService audit;
    private final Clock clock;
    private final Duration retakeCooldown;

    public AssessmentService(AssessmentRepository repository, CompanyTestRepository company, GradingService grading,
                             StudentSkillService skills, ApplicationService applications, JudgePort judge,
                             AuditService audit, Clock clock,
                             @Value("${campusbridge.assessment.retake-cooldown:24h}") Duration retakeCooldown) {
        this.repository = repository;
        this.company = company;
        this.grading = grading;
        this.skills = skills;
        this.applications = applications;
        this.judge = judge;
        this.audit = audit;
        this.clock = clock;
        this.retakeCooldown = retakeCooldown;
    }

    // ---- Tests ------------------------------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<AssessmentSummary> list(CurrentUser user) {
        requireStudent(user);
        List<AttemptRow> attempts = repository.attemptsOf(user.id());
        Instant now = clock.instant();
        return repository.findPublishedPlatform().stream()
                .map(a -> new AssessmentSummary(a.id(), a.title(), a.skill(), a.level(), a.durationSeconds(),
                        a.passPercent(), a.questionCount(), a.totalPoints(), standing(a.id(), a.type(), attempts, now)))
                .toList();
    }

    /** A platform test, or a company test the student is invited to. Any other test is not found. */
    @Transactional(readOnly = true)
    public AssessmentDetail get(CurrentUser user, UUID assessmentId) {
        requireStudent(user);
        AssessmentRow a = visible(user, assessmentId);
        StudentStanding standing = standing(a, repository.attemptsOf(user.id()), clock.instant());
        return new AssessmentDetail(a.id(), a.type().name(), a.title(), a.description(), a.skill(), a.level(),
                a.durationSeconds(), a.passPercent(), a.questionCount(), a.totalPoints(), standing);
    }

    /** The company tests this student was invited to, newest first, with their own result once graded. */
    @Transactional(readOnly = true)
    public List<StudentInvitation> invitations(CurrentUser user) {
        requireStudent(user);
        return company.invitationsOf(user.id(), clock.instant());
    }

    /** An expired open attempt is graded first; that grade is kept even if the new start is then refused. */
    @Transactional(noRollbackFor = ApiException.class)
    public AttemptView start(CurrentUser user, UUID assessmentId) {
        requireStudent(user);
        AssessmentRow assessment = visible(user, assessmentId);
        if (assessment.codingCount() > 0 && !judge.available()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "JUDGE_DISABLED",
                    "This test has coding questions. " + judge.unavailableReason());
        }
        Instant now = clock.instant();
        if (assessment.type() == AssessmentType.COMPANY) {
            return startInvited(user, assessment, now);
        }
        Optional<AttemptRow> open = repository.findOpenAttempt(assessmentId, user.id());
        if (open.isPresent()) {
            AttemptRow attempt = lockOwned(open.get().id(), user);
            if (attempt.open() && now.isBefore(attempt.deadlineAt())) {
                return view(attempt, assessment, now);
            }
            finish(attempt, now);
        }

        StudentStanding standing = standing(assessment, repository.attemptsOf(user.id()), now);
        if ("PASSED".equals(standing.state())) {
            throw ApiException.conflict("ALREADY_PASSED", "You have already passed this test");
        }
        if (standing.retakeAvailableAt() != null) {
            throw ApiException.conflict("RETAKE_COOLDOWN",
                    "You can take this test again after " + standing.retakeAvailableAt());
        }

        UUID id = UUID.randomUUID();
        Instant deadline = AttemptTiming.deadline(now, assessment.durationSeconds());
        if (!repository.insertOpenAttempt(id, assessmentId, user.id(), now, deadline)) {
            // A concurrent start won the race: return its attempt.
            AttemptRow existing = repository.findOpenAttempt(assessmentId, user.id())
                    .orElseThrow(() -> ApiException.conflict("ATTEMPT_CONFLICT", "Try starting the test again"));
            return view(existing, assessment, now);
        }
        audit.record(user.id(), "ATTEMPT_STARTED", "ATTEMPT", id, assessment.title());
        return view(repository.findAttempt(id).orElseThrow(), assessment, now);
    }

    /**
     * The one attempt of a company invitation. The invitation row is locked, so two starts cannot both create an
     * attempt. An invitation that has passed its expiry unstarted is marked EXPIRED and kept that way.
     */
    private AttemptView startInvited(CurrentUser user, AssessmentRow assessment, Instant now) {
        InvitationRow invitation = company.lockInvitation(assessment.id(), user.id())
                .orElseThrow(() -> ApiException.notFound("Assessment"));
        Optional<UUID> existing = company.attemptOf(invitation.id());
        if (existing.isPresent()) {
            AttemptRow attempt = lockOwned(existing.get(), user);
            if (attempt.open() && now.isBefore(attempt.deadlineAt())) {
                return view(attempt, assessment, now);
            }
            if (attempt.open()) {
                finish(attempt, now);
            }
            throw ApiException.conflict("ALREADY_SUBMITTED", "An invitation allows one attempt, and it has ended");
        }
        if (invitation.expiresAt() != null && !now.isBefore(invitation.expiresAt())) {
            company.setInvitationStatus(invitation.id(), "EXPIRED", now);
            throw ApiException.conflict("INVITATION_EXPIRED", "This invitation expired before the test was started");
        }
        UUID id = UUID.randomUUID();
        company.insertInvitedAttempt(id, assessment.id(), user.id(), invitation.id(), now,
                AttemptTiming.deadline(now, assessment.durationSeconds()));
        company.setInvitationStatus(invitation.id(), "STARTED", now);
        audit.record(user.id(), "ATTEMPT_STARTED", "ATTEMPT", id, assessment.title());
        return view(repository.findAttempt(id).orElseThrow(), assessment, now);
    }

    // ---- Attempts ---------------------------------------------------------------------------------------------

    /** The attempt for the workspace. An attempt past its deadline is graded first, then shown as ended. */
    @Transactional
    public AttemptView getAttempt(CurrentUser user, UUID attemptId) {
        requireStudent(user);
        Instant now = clock.instant();
        AttemptRow attempt = lockOwned(attemptId, user);
        if (attempt.open() && !AttemptTiming.acceptsWrite(now, attempt.deadlineAt())) {
            attempt = finish(attempt, now);
        }
        return view(attempt, repository.findById(attempt.assessmentId()), now);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public SavedAnswer saveAnswer(CurrentUser user, UUID attemptId, UUID questionId, String optionKey) {
        requireStudent(user);
        Instant now = clock.instant();
        AttemptRow attempt = lockOwned(attemptId, user);
        if (!attempt.open()) {
            throw ApiException.conflict("ATTEMPT_CLOSED", "This attempt has already been submitted");
        }
        if (!AttemptTiming.acceptsWrite(now, attempt.deadlineAt())) {
            finish(attempt, now);
            throw ApiException.conflict("ATTEMPT_EXPIRED", "Time is up. Answers saved before the deadline are graded");
        }
        String kind = repository.questionKind(attempt.assessmentId(), questionId)
                .orElseThrow(() -> ApiException.notFound("Question"));
        if (!"MCQ".equals(kind)) {
            throw ApiException.badRequest("UNSUPPORTED_QUESTION_KIND", "Only multiple-choice answers can be saved");
        }
        if (!repository.optionExists(questionId, optionKey)) {
            throw ApiException.badRequest("UNKNOWN_OPTION", "Choose one of the listed options");
        }
        repository.saveAnswer(attemptId, questionId, optionKey, now);
        return new SavedAnswer(questionId, optionKey, now);
    }

    /** Idempotent: a repeated submit returns the existing result. */
    @Transactional
    public AttemptResult submit(CurrentUser user, UUID attemptId) {
        requireStudent(user);
        AttemptRow attempt = lockOwned(attemptId, user);
        if (attempt.open()) {
            attempt = finish(attempt, clock.instant());
        }
        return result(attempt);
    }

    @Transactional
    public AttemptResult result(CurrentUser user, UUID attemptId) {
        requireStudent(user);
        Instant now = clock.instant();
        AttemptRow attempt = lockOwned(attemptId, user);
        if (attempt.open()) {
            if (AttemptTiming.acceptsWrite(now, attempt.deadlineAt())) {
                throw ApiException.conflict("ATTEMPT_IN_PROGRESS", "Submit the attempt to see its result");
            }
            attempt = finish(attempt, now);
        }
        return result(attempt);
    }

    @Transactional(readOnly = true)
    public List<EvidenceItem> evidence(CurrentUser user) {
        requireStudent(user);
        return repository.evidenceOf(user.id());
    }

    /**
     * For the expiry sweep: grades one open attempt whose deadline has passed. Does nothing if it was already
     * finished, for example by the student's own submit.
     */
    @Transactional
    public boolean finishExpired(UUID attemptId) {
        Instant now = clock.instant();
        Optional<AttemptRow> attempt = repository.lockAttempt(attemptId);
        if (attempt.isEmpty() || !attempt.get().open() || AttemptTiming.acceptsWrite(now, attempt.get().deadlineAt())) {
            return false;
        }
        finish(attempt.get(), now);
        return true;
    }

    // ---- Grading ----------------------------------------------------------------------------------------------

    /**
     * Ends and grades a locked open attempt, then writes evidence for a platform pass. Must run inside the
     * transaction that locked the row.
     */
    private AttemptRow finish(AttemptRow attempt, Instant now) {
        AssessmentRow assessment = repository.findById(attempt.assessmentId());
        boolean expired = !AttemptTiming.acceptsWrite(now, attempt.deadlineAt());
        Instant endedAt = expired ? attempt.deadlineAt() : now;

        List<GradableAnswer> answers = new ArrayList<>();
        for (GradingRow row : repository.gradingRows(attempt.id(), attempt.assessmentId())) {
            if (!"MCQ".equals(row.kind())) {
                throw new IllegalStateException("Coding questions need the judge, which is disabled");
            }
            answers.add(new GradableAnswer.Mcq(row.questionId(), row.points(), row.correctOptionKey(),
                    row.selectedOptionKey()));
        }
        AttemptGrade grade = grading.grade(answers, assessment.passPercent());
        boolean pending = grade.outcome() == AttemptGrade.Outcome.PENDING;
        repository.finishAttempt(attempt.id(), pending ? "PENDING" : "GRADED", endedAt, expired ? "EXPIRY" : "SUBMIT",
                grade, pending ? null : now);
        for (AttemptGrade.QuestionGrade q : grade.questions()) {
            repository.recordQuestionScore(attempt.id(), q.questionId(), q.earned());
        }

        Optional<Integer> evidence = assessment.type() == AssessmentType.PLATFORM
                ? EvidencePolicy.evidenceLevel(assessment.type(), grade.outcome(), assessment.level())
                : Optional.empty();
        if (evidence.isPresent()) {
            repository.insertEvidence(attempt.studentId(), assessment.skillId(), evidence.get(), assessment.id(),
                    attempt.id(), grade.percent(), now);
            skills.raiseVerifiedLevel(attempt.studentId(), assessment.skillId(), evidence.get(), now);
        }
        if (attempt.invitationId() != null) {
            company.setInvitationStatus(attempt.invitationId(), pending ? "SUBMITTED" : "GRADED", now);
            UUID applicationId = company.findInvitationById(attempt.invitationId()).orElseThrow().applicationId();
            if (!pending && applicationId != null) {
                applications.recordAssessed(applicationId, attempt.studentId());
            }
        }
        audit.record(attempt.studentId(), "ATTEMPT_GRADED", "ATTEMPT", attempt.id(),
                grade.outcome() + " " + grade.percent() + "%" + (expired ? " (expired)" : ""));
        return repository.findAttempt(attempt.id()).orElseThrow();
    }

    // ---- Mapping ----------------------------------------------------------------------------------------------

    private AttemptView view(AttemptRow attempt, AssessmentRow assessment, Instant now) {
        List<AttemptQuestion> questions = List.of();
        if (attempt.open()) {
            Map<UUID, List<OptionView>> options = repository.options(assessment.id());
            Map<UUID, String> choices = repository.savedChoices(attempt.id());
            questions = repository.questions(assessment.id()).stream()
                    .map(q -> new AttemptQuestion(q.id(), q.position(), q.kind(), q.label(), q.points(), q.prompt(),
                            options.getOrDefault(q.id(), List.of()), choices.get(q.id())))
                    .toList();
        }
        return new AttemptView(attempt.id(), ref(assessment), attempt.status(), attempt.startedAt(),
                attempt.deadlineAt(), now, questions);
    }

    private AttemptResult result(AttemptRow attempt) {
        AssessmentRow assessment = repository.findById(attempt.assessmentId());
        EvidenceRef evidence = repository.evidenceLevel(attempt.id())
                .map(level -> new EvidenceRef(assessment.skill(), level,
                        skills.verifiedLevels(attempt.studentId()).getOrDefault(assessment.skillId(), 0)))
                .orElse(null);
        Instant retakeAt = assessment.type() == AssessmentType.PLATFORM && "FAILED".equals(attempt.outcome())
                ? retakeAvailableAt(attempt, clock.instant()) : null;
        return new AttemptResult(attempt.id(), ref(assessment), attempt.status(), attempt.outcome(),
                attempt.earned(), attempt.possible() == null ? assessment.totalPoints() : attempt.possible(),
                attempt.percent() == null ? BigDecimal.ZERO : attempt.percent(),
                repository.answeredCount(attempt.id()), assessment.questionCount(), attempt.startedAt(),
                attempt.endedAt(), attempt.endedBy(), attempt.gradedAt(), evidence, retakeAt);
    }

    private StudentStanding standing(AssessmentRow assessment, List<AttemptRow> allAttempts, Instant now) {
        return standing(assessment.id(), assessment.type(), allAttempts, now);
    }

    /** Company tests have one attempt, so they never offer a retake. */
    private StudentStanding standing(UUID assessmentId, AssessmentType type, List<AttemptRow> allAttempts,
                                     Instant now) {
        List<AttemptRow> attempts = allAttempts.stream().filter(a -> a.assessmentId().equals(assessmentId)).toList();
        if (attempts.isEmpty()) {
            return new StudentStanding("NOT_STARTED", null, null, null, 0, null);
        }
        AttemptRow latest = attempts.getFirst();
        BigDecimal best = attempts.stream().map(AttemptRow::percent).filter(Objects::nonNull)
                .max(Comparator.naturalOrder()).orElse(null);
        boolean passed = attempts.stream().anyMatch(a -> "PASSED".equals(a.outcome()));
        AttemptRow open = attempts.stream().filter(AttemptRow::open).findFirst().orElse(null);
        String state;
        Instant retakeAt = null;
        if (passed) {
            state = "PASSED";
        } else if (open != null) {
            state = "IN_PROGRESS";
        } else if ("FAILED".equals(latest.outcome())) {
            state = "FAILED";
            retakeAt = type == AssessmentType.PLATFORM ? retakeAvailableAt(latest, now) : null;
        } else {
            state = "NOT_STARTED";
        }
        return new StudentStanding(state, open == null ? null : open.id(), latest.id(), best, attempts.size(),
                retakeAt);
    }

    /** When a failed attempt may be retaken, or null when it already may. */
    private Instant retakeAvailableAt(AttemptRow failed, Instant now) {
        if (failed.endedAt() == null) {
            return null;
        }
        Instant at = failed.endedAt().plus(retakeCooldown);
        return now.isBefore(at) ? at : null;
    }

    private static AssessmentRef ref(AssessmentRow a) {
        return new AssessmentRef(a.id(), a.type().name(), a.title(), a.skill(), a.level(), a.passPercent());
    }

    /** A published platform test, or a published company test this student is invited to; otherwise 404. */
    private AssessmentRow visible(CurrentUser user, UUID assessmentId) {
        return repository.findPublished(assessmentId)
                .filter(a -> a.type() == AssessmentType.PLATFORM || company.isInvited(a.id(), user.id()))
                .orElseThrow(() -> ApiException.notFound("Assessment"));
    }

    /** The attempt, locked, if it belongs to this student. Anyone else's attempt is reported as not found. */
    private AttemptRow lockOwned(UUID attemptId, CurrentUser user) {
        return repository.lockAttempt(attemptId).filter(a -> a.studentId().equals(user.id()))
                .orElseThrow(() -> ApiException.notFound("Attempt"));
    }

    private static void requireStudent(CurrentUser user) {
        if (!user.is(Role.STUDENT)) {
            throw ApiException.forbidden("Tests are for student accounts");
        }
    }
}
