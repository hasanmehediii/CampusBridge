package com.campusbridge.learning;

import com.campusbridge.common.ApiException;
import com.campusbridge.common.PageResponse;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.learning.LearningRepository.LessonContentRow;
import com.campusbridge.learning.LearningRepository.LessonRow;
import com.campusbridge.learning.LearningRepository.ModuleRow;
import com.campusbridge.learning.LearningRepository.TrackRow;
import com.campusbridge.learning.dto.LearningDtos.LessonDetail;
import com.campusbridge.learning.dto.LearningDtos.LessonOutline;
import com.campusbridge.learning.dto.LearningDtos.LessonProgress;
import com.campusbridge.learning.dto.LearningDtos.ModuleOutline;
import com.campusbridge.learning.dto.LearningDtos.SkillResponse;
import com.campusbridge.learning.dto.LearningDtos.TitleRef;
import com.campusbridge.learning.dto.LearningDtos.TrackDetail;
import com.campusbridge.learning.dto.LearningDtos.TrackSummary;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Published learning content and the student's own lesson progress. Any signed-in role can read content;
 * only students have progress. Lesson completion is progress only and never creates verified skill evidence.
 */
@Service
public class LearningService {

    private final LearningRepository repository;
    private final Clock clock;

    public LearningService(LearningRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<SkillResponse> skills() {
        return repository.findAllSkills();
    }

    @Transactional(readOnly = true)
    public PageResponse<TrackSummary> tracks(CurrentUser user, Integer page, Integer size) {
        int pageNumber = PageResponse.clampPage(page);
        int pageSize = PageResponse.clampSize(size);
        List<TrackSummary> items = repository
                .findPublishedTracks(progressOwner(user), pageSize, (long) pageNumber * pageSize).stream()
                .map(LearningService::toSummary).toList();
        return new PageResponse<>(items, pageNumber, pageSize, repository.countPublishedTracks());
    }

    @Transactional(readOnly = true)
    public TrackDetail track(CurrentUser user, UUID trackId) {
        UUID studentId = progressOwner(user);
        TrackRow track = repository.findPublishedTrack(trackId, studentId)
                .orElseThrow(() -> ApiException.notFound("Track"));
        List<LessonRow> lessons = repository.findPublishedLessons(trackId, studentId);

        List<ModuleOutline> modules = new ArrayList<>();
        for (ModuleRow module : repository.findModules(trackId)) {
            List<LessonOutline> outlines = lessons.stream()
                    .filter(lesson -> lesson.moduleId().equals(module.id()))
                    .map(lesson -> new LessonOutline(lesson.id(), lesson.slug(), lesson.title(), lesson.minutes(),
                            lesson.position(), lesson.completedAt() != null))
                    .toList();
            if (!outlines.isEmpty()) {
                modules.add(new ModuleOutline(module.id(), module.title(), module.position(), outlines));
            }
        }
        return new TrackDetail(track.id(), track.slug(), track.title(), track.summary(), track.skill(),
                track.lessonCount(), track.completedLessonCount(), modules);
    }

    @Transactional(readOnly = true)
    public LessonDetail lesson(CurrentUser user, UUID lessonId) {
        UUID studentId = progressOwner(user);
        LessonContentRow lesson = repository.findPublishedLesson(lessonId, studentId)
                .orElseThrow(() -> ApiException.notFound("Lesson"));

        List<UUID> order = repository.findPublishedLessons(lesson.trackId(), null).stream()
                .map(LessonRow::id).toList();
        int index = order.indexOf(lesson.id());
        UUID previous = index > 0 ? order.get(index - 1) : null;
        UUID next = index >= 0 && index < order.size() - 1 ? order.get(index + 1) : null;

        return new LessonDetail(lesson.id(), lesson.slug(), lesson.title(), lesson.minutes(), lesson.bodyMarkdown(),
                lesson.completedAt() != null, lesson.completedAt(), new TitleRef(lesson.trackId(), lesson.trackTitle()),
                new TitleRef(lesson.moduleId(), lesson.moduleTitle()), previous, next);
    }

    /** Idempotent. Marking complete again keeps the first completion time. */
    @Transactional
    public LessonProgress saveProgress(CurrentUser user, UUID lessonId, boolean completed) {
        if (!user.is(Role.STUDENT)) {
            throw ApiException.forbidden("Only students track lesson progress");
        }
        repository.findPublishedLesson(lessonId, null).orElseThrow(() -> ApiException.notFound("Lesson"));
        Instant completedAt = repository.saveProgress(user.id(), lessonId, completed, clock.instant());
        return new LessonProgress(lessonId, completedAt != null, completedAt);
    }

    /** Progress is shown only for students; other roles read content without progress. */
    private static UUID progressOwner(CurrentUser user) {
        return user.is(Role.STUDENT) ? user.id() : null;
    }

    private static TrackSummary toSummary(TrackRow row) {
        return new TrackSummary(row.id(), row.slug(), row.title(), row.summary(), row.skill(), row.lessonCount(),
                row.completedLessonCount());
    }
}
