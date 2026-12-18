package com.campusbridge.practice.dto;

import com.campusbridge.judge.SubmissionState;
import com.campusbridge.learning.dto.LearningDtos.SkillRef;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

/**
 * Practice DTOs. Question payloads never carry the answer key, explanations or hidden coding cases; the key and
 * explanation are returned only after the student answers.
 */
public final class PracticeDtos {

    public static final int MAX_SOURCE_BYTES = 32 * 1024;
    public static final int MAX_CASE_TEXT_BYTES = 4 * 1024;
    public static final int MAX_CASES = 10;

    private PracticeDtos() {
    }

    public record PracticeQuestionSummary(UUID id, String kind, String label, String difficulty, int points,
                                          SkillRef skill, String preview) {
    }

    public record OptionResponse(String key, String label) {
    }

    /** A visible coding example. Hidden cases are never sent. */
    public record SampleCase(String input, String expected, String demoOutput) {
    }

    public record PracticeQuestionDetail(UUID id, String kind, String label, String difficulty, int points,
                                         SkillRef skill, String promptMarkdown, List<OptionResponse> options,
                                         String language, List<SampleCase> sampleCases, boolean judgeAvailable,
                                         List<String> availableLanguages) {
    }

    public record PracticeAnswerRequest(@NotBlank @Size(max = 16) String optionKey) {
    }

    /** Immediate feedback. Practice never creates verified skill evidence. */
    public record PracticeAnswerResult(UUID questionId, boolean correct, String correctOptionKey,
                                       String explanationMarkdown) {
    }

    public enum CodeRunMode { SAMPLES, CUSTOM, GRADE }

    public record CustomCase(@NotNull @Size(max = MAX_CASE_TEXT_BYTES) String input,
                             @Size(max = MAX_CASE_TEXT_BYTES) String expected) {
    }

    public record CodeRunRequest(@NotBlank @Size(max = MAX_SOURCE_BYTES) String source, @NotNull CodeRunMode mode,
                                 @Size(max = MAX_CASES) List<@NotNull @Valid CustomCase> cases,
                                 @Size(max = 20) String language) {
    }

    public record CodeCaseResult(String input, String expected, SubmissionState status, String stdout, String stderr,
                                 String compileOutput) {
    }

    /** Grade includes all official cases. Case details are returned only for public samples and custom runs. */
    public record CodeRunResult(CodeRunMode mode, Boolean passed, List<CodeCaseResult> cases) {
    }
}
