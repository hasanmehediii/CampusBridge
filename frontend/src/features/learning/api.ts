import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPut, type Page } from '../../api/client';
import { shouldRetry } from '../../api/errors';
import type { LessonDetail, LessonProgress, TrackDetail, TrackSummary } from './types';

export const learningKeys = {
  all: ['learning'] as const,
  tracks: () => [...learningKeys.all, 'tracks'] as const,
  trackDetails: () => [...learningKeys.all, 'track'] as const,
  track: (trackId: string) => [...learningKeys.trackDetails(), trackId] as const,
  lesson: (lessonId: string) => [...learningKeys.all, 'lesson', lessonId] as const,
};

const TRACK_PAGE_SIZE = 20;

export function fetchTracks(signal?: AbortSignal): Promise<Page<TrackSummary>> {
  return apiGet(`/tracks?page=0&size=${TRACK_PAGE_SIZE}`, signal);
}

export function fetchTrack(trackId: string, signal?: AbortSignal): Promise<TrackDetail> {
  return apiGet(`/tracks/${encodeURIComponent(trackId)}`, signal);
}

export function fetchLesson(lessonId: string, signal?: AbortSignal): Promise<LessonDetail> {
  return apiGet(`/lessons/${encodeURIComponent(lessonId)}`, signal);
}

export function saveLessonProgress(lessonId: string, completed: boolean): Promise<LessonProgress> {
  return apiPut(`/lessons/${encodeURIComponent(lessonId)}/progress`, { completed });
}

export function useTracks() {
  return useQuery({
    queryKey: learningKeys.tracks(),
    queryFn: ({ signal }) => fetchTracks(signal),
    retry: shouldRetry,
  });
}

export function useTrack(trackId: string) {
  return useQuery({
    queryKey: learningKeys.track(trackId),
    queryFn: ({ signal }) => fetchTrack(trackId, signal),
    retry: shouldRetry,
  });
}

export function useLesson(lessonId: string) {
  return useQuery({
    queryKey: learningKeys.lesson(lessonId),
    queryFn: ({ signal }) => fetchLesson(lessonId, signal),
    retry: shouldRetry,
  });
}

export function useLessonProgress(lessonId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (completed: boolean) => saveLessonProgress(lessonId, completed),
    onSuccess: (progress) => {
      queryClient.setQueryData<LessonDetail>(learningKeys.lesson(lessonId), (lesson) =>
        lesson ? { ...lesson, completed: progress.completed, completedAt: progress.completedAt } : lesson,
      );
      void queryClient.invalidateQueries({ queryKey: learningKeys.tracks() });
      void queryClient.invalidateQueries({ queryKey: learningKeys.trackDetails() });
    },
  });
}
