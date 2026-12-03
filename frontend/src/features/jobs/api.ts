import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, type Page } from '../../api/client';
import { shouldRetry } from '../../api/errors';
import { applicationKeys } from '../applications/api';
import type { StudentApplication } from '../applications/types';
import { jobSearchQuery, type JobFilters } from './filters';
import type { Match, PublicJob, Skill } from './types';

export const jobKeys = {
  all: ['jobs'] as const,
  search: (query: string) => ['jobs', 'search', query] as const,
  detail: (jobId: string) => ['jobs', 'detail', jobId] as const,
  match: (jobId: string) => ['jobs', 'match', jobId] as const,
  skills: ['skills'] as const,
};

export function useJobSearch(filters: JobFilters, isStudent: boolean) {
  const query = jobSearchQuery(filters, isStudent);
  return useQuery({
    queryKey: jobKeys.search(query),
    queryFn: ({ signal }) => apiGet<Page<PublicJob>>(`/jobs?${query}`, signal),
    retry: shouldRetry,
    placeholderData: keepPreviousData,
  });
}

export function useJob(jobId: string) {
  return useQuery({
    queryKey: jobKeys.detail(jobId),
    queryFn: ({ signal }) => apiGet<PublicJob>(`/jobs/${encodeURIComponent(jobId)}`, signal),
    retry: shouldRetry,
  });
}

export function useJobMatch(jobId: string, enabled: boolean) {
  return useQuery({
    queryKey: jobKeys.match(jobId),
    queryFn: ({ signal }) => apiGet<Match>(`/jobs/${encodeURIComponent(jobId)}/match`, signal),
    retry: shouldRetry,
    enabled,
  });
}

/** The skill catalog. Rarely changes, so it is cached for the session. */
export function useSkillCatalog() {
  return useQuery({
    queryKey: jobKeys.skills,
    queryFn: ({ signal }) => apiGet<Skill[]>('/skills', signal),
    retry: shouldRetry,
    staleTime: Infinity,
  });
}

export function useApply(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (cvId: string) =>
      apiPost<StudentApplication>(`/jobs/${encodeURIComponent(jobId)}/applications`, { cvId }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: jobKeys.all });
      void queryClient.invalidateQueries({ queryKey: applicationKeys.mine });
    },
  });
}
