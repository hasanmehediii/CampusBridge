import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPut } from '../../api/client';
import { shouldRetry } from '../../api/errors';
import { applicationKeys } from '../applications/api';
import { jobKeys } from '../jobs/api';
import { profileKeys } from '../profile/api';
import type {
  AssessmentSummary,
  AttemptResult,
  AttemptView,
  EvidenceItem,
  SavedAnswer,
  StudentInvitation,
} from './types';

export const assessmentKeys = {
  all: ['assessments'] as const,
  list: () => [...assessmentKeys.all, 'list'] as const,
  attempt: (attemptId: string) => [...assessmentKeys.all, 'attempt', attemptId] as const,
  result: (attemptId: string) => [...assessmentKeys.all, 'result', attemptId] as const,
  evidence: () => [...assessmentKeys.all, 'evidence'] as const,
  invitations: () => [...assessmentKeys.all, 'invitations'] as const,
};

export function useAssessments() {
  return useQuery({
    queryKey: assessmentKeys.list(),
    queryFn: ({ signal }) => apiGet<AssessmentSummary[]>('/assessments', signal),
    retry: shouldRetry,
  });
}

export function useEvidence() {
  return useQuery({
    queryKey: assessmentKeys.evidence(),
    queryFn: ({ signal }) => apiGet<EvidenceItem[]>('/students/me/evidence', signal),
    retry: shouldRetry,
  });
}

/** Company tests the student was invited to. */
export function useInvitations(enabled = true) {
  return useQuery({
    queryKey: assessmentKeys.invitations(),
    queryFn: ({ signal }) => apiGet<StudentInvitation[]>('/students/me/invitations', signal),
    retry: shouldRetry,
    enabled,
  });
}

/** Starts a timed attempt, or returns the open one. The server sets the deadline. */
export function useStartAttempt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (assessmentId: string) =>
      apiPost<AttemptView>(`/assessments/${encodeURIComponent(assessmentId)}/attempts`),
    onSuccess: (attempt) => {
      queryClient.setQueryData(assessmentKeys.attempt(attempt.id), attempt);
      void queryClient.invalidateQueries({ queryKey: assessmentKeys.list() });
      void queryClient.invalidateQueries({ queryKey: assessmentKeys.invitations() });
    },
  });
}

export function useAttempt(attemptId: string) {
  return useQuery({
    queryKey: assessmentKeys.attempt(attemptId),
    queryFn: ({ signal }) => apiGet<AttemptView>(`/attempts/${encodeURIComponent(attemptId)}`, signal),
    retry: shouldRetry,
    // The server copy is the source of truth; never refetch under the student mid-test.
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
}

export function useSaveAnswer(attemptId: string) {
  return useMutation({
    mutationFn: ({ questionId, optionKey }: { questionId: string; optionKey: string }) =>
      apiPut<SavedAnswer>(`/attempts/${encodeURIComponent(attemptId)}/answers/${encodeURIComponent(questionId)}`, {
        optionKey,
      }),
  });
}

/** Idempotent on the server: a repeat returns the same result. */
export function useSubmitAttempt(attemptId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<AttemptResult>(`/attempts/${encodeURIComponent(attemptId)}/submit`),
    onSuccess: (result) => {
      queryClient.setQueryData(assessmentKeys.result(attemptId), result);
      invalidateAfterGrading(queryClient, attemptId);
    },
  });
}

export function useAttemptResult(attemptId: string) {
  return useQuery({
    queryKey: assessmentKeys.result(attemptId),
    queryFn: ({ signal }) => apiGet<AttemptResult>(`/attempts/${encodeURIComponent(attemptId)}/result`, signal),
    retry: shouldRetry,
  });
}

/** Grading can change the verified level or an application's status, so every view built on them is refreshed. */
export function invalidateAfterGrading(queryClient: ReturnType<typeof useQueryClient>, attemptId: string) {
  void queryClient.invalidateQueries({ queryKey: assessmentKeys.list() });
  void queryClient.invalidateQueries({ queryKey: assessmentKeys.evidence() });
  void queryClient.invalidateQueries({ queryKey: assessmentKeys.invitations() });
  void queryClient.invalidateQueries({
    queryKey: assessmentKeys.attempt(attemptId),
  });
  void queryClient.invalidateQueries({ queryKey: profileKeys.skills });
  void queryClient.invalidateQueries({ queryKey: jobKeys.all });
  void queryClient.invalidateQueries({ queryKey: applicationKeys.mine });
}
