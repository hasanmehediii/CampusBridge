package com.campusbridge.learning.dto;

import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Learning DTOs. Shapes match docs/openapi.yaml and frontend/src/features/learning/types.ts. */
public final class LearningDtos {

    private LearningDtos() {
    }

    public record SkillResponse(UUID id, String slug, String name, String category) {
    }

    public record SkillRef(String slug, String name) {
    }

    /** Completion counts are for the signed-in student; other roles always see 0. */
    public record TrackSummary(UUID id, String slug, String title, String summary, SkillRef skill, int lessonCount,
                               int completedLessonCount) {
    }

    public record LessonOutline(UUID id, String slug, String title, int minutes, int position, boolean completed) {
    }

    public record ModuleOutline(UUID id, String title, int position, List<LessonOutline> lessons) {
    }

    public record TrackDetail(UUID id, String slug, String title, String summary, SkillRef skill, int lessonCount,
                              int completedLessonCount, List<ModuleOutline> modules) {
    }

    public record TitleRef(UUID id, String title) {
    }

    public record LessonDetail(UUID id, String slug, String title, int minutes, String bodyMarkdown,
                               boolean completed, Instant completedAt, TitleRef track, TitleRef module,
                               UUID previousLessonId, UUID nextLessonId) {
    }

    public record LessonProgressRequest(@NotNull Boolean completed) {
    }

    public record LessonProgress(UUID lessonId, boolean completed, Instant completedAt) {
    }
}
