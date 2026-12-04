package com.campusbridge.assessment;

import com.campusbridge.assessment.dto.AssessmentDtos.AssessmentDetail;
import com.campusbridge.assessment.dto.AssessmentDtos.AssessmentSummary;
import com.campusbridge.assessment.dto.AssessmentDtos.AttemptResult;
import com.campusbridge.assessment.dto.AssessmentDtos.AttemptView;
import com.campusbridge.assessment.dto.AssessmentDtos.EvidenceItem;
import com.campusbridge.assessment.dto.AssessmentDtos.SaveAnswerRequest;
import com.campusbridge.assessment.dto.AssessmentDtos.SavedAnswer;
import com.campusbridge.assessment.dto.CompanyTestDtos.StudentInvitation;
import com.campusbridge.identity.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Student tests, company invitations, attempts and verified evidence. The service rejects other roles. */
@RestController
@RequestMapping("/api/v1")
public class AssessmentController {

    private final AssessmentService service;

    public AssessmentController(AssessmentService service) {
        this.service = service;
    }

    @GetMapping("/assessments")
    List<AssessmentSummary> list(@AuthenticationPrincipal AuthenticatedUser principal) {
        return service.list(principal.currentUser());
    }

    @GetMapping("/assessments/{assessmentId}")
    AssessmentDetail get(@PathVariable UUID assessmentId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.get(principal.currentUser(), assessmentId);
    }

    /** Starts a timed attempt, or returns the open one. */
    @PostMapping("/assessments/{assessmentId}/attempts")
    AttemptView start(@PathVariable UUID assessmentId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.start(principal.currentUser(), assessmentId);
    }

    @GetMapping("/attempts/{attemptId}")
    AttemptView attempt(@PathVariable UUID attemptId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.getAttempt(principal.currentUser(), attemptId);
    }

    @PutMapping("/attempts/{attemptId}/answers/{questionId}")
    SavedAnswer save(@PathVariable UUID attemptId, @PathVariable UUID questionId,
                     @Valid @RequestBody SaveAnswerRequest request,
                     @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.saveAnswer(principal.currentUser(), attemptId, questionId, request.optionKey());
    }

    @PostMapping("/attempts/{attemptId}/submit")
    AttemptResult submit(@PathVariable UUID attemptId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.submit(principal.currentUser(), attemptId);
    }

    @GetMapping("/attempts/{attemptId}/result")
    AttemptResult result(@PathVariable UUID attemptId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.result(principal.currentUser(), attemptId);
    }

    @GetMapping("/students/me/evidence")
    List<EvidenceItem> evidence(@AuthenticationPrincipal AuthenticatedUser principal) {
        return service.evidence(principal.currentUser());
    }

    /** Company tests this student was invited to. Start one with {@code POST /assessments/{assessmentId}/attempts}. */
    @GetMapping("/students/me/invitations")
    List<StudentInvitation> invitations(@AuthenticationPrincipal AuthenticatedUser principal) {
        return service.invitations(principal.currentUser());
    }
}
