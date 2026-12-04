import { useMutation, useQuery } from '@tanstack/react-query';
import { apiGet, apiPost, type Page } from '../../api/client';
import { shouldRetry } from '../../api/errors';
import type { CodeRunRequest, CodeRunResult, PracticeAnswerResult, PracticeQuestionDetail, PracticeQuestionSummary } from './types';

export const PRACTICE_PAGE_SIZE = 20;

export const practiceKeys = {
  all: ['practice'] as const,
  list: (skill: string | null, page: number) => [...practiceKeys.all, 'list', skill ?? 'all', page] as const,
  question: (questionId: string) => [...practiceKeys.all, 'question', questionId] as const,
};

export function practiceListPath(skill: string | null, page: number): string {
  const params = new URLSearchParams({ page: String(page), size: String(PRACTICE_PAGE_SIZE) });
  if (skill) {
    params.set('skill', skill);
  }
  return `/practice/questions?${params.toString()}`;
}

export function usePracticeQuestions(skill: string | null, page: number, enabled = true) {
  return useQuery({
    queryKey: practiceKeys.list(skill, page),
    enabled,
    queryFn: ({ signal }) => apiGet<Page<PracticeQuestionSummary>>(practiceListPath(skill, page), signal),
    retry: shouldRetry,
  });
}

export function usePracticeQuestion(questionId: string) {
  return useQuery({
    queryKey: practiceKeys.question(questionId),
    queryFn: ({ signal }) =>
      apiGet<PracticeQuestionDetail>(`/practice/questions/${encodeURIComponent(questionId)}`, signal),
    retry: shouldRetry,
  });
}

/** Checks one answer. Nothing is stored and no skill evidence is created. */
export function usePracticeAnswer(questionId: string) {
  return useMutation({
    mutationFn: (optionKey: string) =>
      apiPost<PracticeAnswerResult>(`/practice/questions/${encodeURIComponent(questionId)}/answer`, { optionKey }),
  });
}

export function usePracticeCodeRun(questionId: string) {
  return useMutation({
    mutationFn: (request: CodeRunRequest) =>
      apiPost<CodeRunResult>(`/practice/questions/${encodeURIComponent(questionId)}/code-runs`, request),
  });
}
