import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from '../../api/client';
import { shouldRetry } from '../../api/errors';
import type { StudentApplication } from './types';

export const applicationKeys = {
  mine: ['applications', 'mine'] as const,
};

export function useMyApplications() {
  return useQuery({
    queryKey: applicationKeys.mine,
    queryFn: ({ signal }) => apiGet<StudentApplication[]>('/students/me/applications', signal),
    retry: shouldRetry,
  });
}

export function useWithdraw() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (applicationId: string) =>
      apiPost<StudentApplication>(`/applications/${encodeURIComponent(applicationId)}/withdraw`),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: applicationKeys.mine });
      void queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
}
