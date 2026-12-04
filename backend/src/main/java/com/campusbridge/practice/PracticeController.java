package com.campusbridge.practice;

import com.campusbridge.common.PageResponse;
import com.campusbridge.identity.AuthenticatedUser;
import com.campusbridge.practice.dto.PracticeDtos.CodeRunRequest;
import com.campusbridge.practice.dto.PracticeDtos.CodeRunResult;
import com.campusbridge.practice.dto.PracticeDtos.PracticeAnswerRequest;
import com.campusbridge.practice.dto.PracticeDtos.PracticeAnswerResult;
import com.campusbridge.practice.dto.PracticeDtos.PracticeQuestionDetail;
import com.campusbridge.practice.dto.PracticeDtos.PracticeQuestionSummary;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Student practice questions with immediate feedback. The service rejects other roles. */
@RestController
@RequestMapping("/api/v1/practice/questions")
public class PracticeController {

    private final PracticeService service;

    public PracticeController(PracticeService service) {
        this.service = service;
    }

    @GetMapping
    PageResponse<PracticeQuestionSummary> list(@RequestParam(required = false) String skill,
                                               @RequestParam(required = false) Integer page,
                                               @RequestParam(required = false) Integer size,
                                               @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.list(principal.currentUser(), skill, page, size);
    }

    @GetMapping("/{questionId}")
    PracticeQuestionDetail get(@PathVariable UUID questionId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.get(principal.currentUser(), questionId);
    }

    @PostMapping("/{questionId}/answer")
    PracticeAnswerResult answer(@PathVariable UUID questionId, @Valid @RequestBody PracticeAnswerRequest request,
                                @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.answer(principal.currentUser(), questionId, request.optionKey());
    }

    @PostMapping("/{questionId}/code-runs")
    CodeRunResult runCode(@PathVariable UUID questionId, @Valid @RequestBody CodeRunRequest request,
                          @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.runCode(principal.currentUser(), questionId, request);
    }
}
