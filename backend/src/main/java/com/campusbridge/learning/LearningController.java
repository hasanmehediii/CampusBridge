package com.campusbridge.learning;

import com.campusbridge.common.PageResponse;
import com.campusbridge.identity.AuthenticatedUser;
import com.campusbridge.learning.dto.LearningDtos.LessonDetail;
import com.campusbridge.learning.dto.LearningDtos.LessonProgress;
import com.campusbridge.learning.dto.LearningDtos.LessonProgressRequest;
import com.campusbridge.learning.dto.LearningDtos.SkillResponse;
import com.campusbridge.learning.dto.LearningDtos.TrackDetail;
import com.campusbridge.learning.dto.LearningDtos.TrackSummary;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Skill catalog, published tracks and lessons, and the student's own lesson progress. Signed-in only. */
@RestController
@RequestMapping("/api/v1")
public class LearningController {

    private final LearningService service;

    public LearningController(LearningService service) {
        this.service = service;
    }

    @GetMapping("/skills")
    List<SkillResponse> skills() {
        return service.skills();
    }

    @GetMapping("/tracks")
    PageResponse<TrackSummary> tracks(@RequestParam(required = false) Integer page,
                                      @RequestParam(required = false) Integer size,
                                      @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.tracks(principal.currentUser(), page, size);
    }

    @GetMapping("/tracks/{trackId}")
    TrackDetail track(@PathVariable UUID trackId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.track(principal.currentUser(), trackId);
    }

    @GetMapping("/lessons/{lessonId}")
    LessonDetail lesson(@PathVariable UUID lessonId, @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.lesson(principal.currentUser(), lessonId);
    }

    @PutMapping("/lessons/{lessonId}/progress")
    LessonProgress saveProgress(@PathVariable UUID lessonId, @Valid @RequestBody LessonProgressRequest request,
                                @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.saveProgress(principal.currentUser(), lessonId, request.completed());
    }
}
