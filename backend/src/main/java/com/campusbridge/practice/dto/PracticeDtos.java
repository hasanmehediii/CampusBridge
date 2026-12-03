package com.campusbridge.practice.dto;

import com.campusbridge.learning.dto.LearningDtos.SkillRef;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

/**
 * Practice DTOs. Question payloads never carry the answer key, explanations or hidden coding cases; the key and
 * explanation are returned only after the student answers.
 */
public final class PracticeDtos {

    private PracticeDtos() {
    }

    public record PracticeQuestionSummary(UUID id, String kind, String label, String difficulty, int points,
                                          SkillRef skill, String preview) {
    }

    public record OptionResponse(String key, String label) {
    }

    /** A visible coding example. Hidden cases are never sent. */
    public record SampleCase(String input, String expected) {
    }

    public record PracticeQuestionDetail(UUID id, String kind, String label, String difficulty, int points,
                                         SkillRef skill, String promptMarkdown, List<OptionResponse> options,
                                         String language, List<SampleCase> sampleCases, boolean judgeAvailable) {
    }

    public record PracticeAnswerRequest(@NotBlank @Size(max = 16) String optionKey) {
    }

    /** Immediate feedback. Practice never creates verified skill evidence. */
    public record PracticeAnswerResult(UUID questionId, boolean correct, String correctOptionKey,
                                       String explanationMarkdown) {
    }
}
