import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from '../../api/client';
import { clearCsrfToken } from '../../api/csrf';
import { ApiError, shouldRetry } from '../../api/errors';
import type { LoginRequest, Me, RecruiterRegistration, StudentRegistration } from './types';

export const authKeys = {
  me: ['auth', 'me'] as const,
};

/** The signed-in user, or null when there is no session. */
export async function fetchMe(signal?: AbortSignal): Promise<Me | null> {
  try {
    return await apiGet<Me>('/auth/me', signal);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

export function useMe() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: ({ signal }) => fetchMe(signal),
    retry: shouldRetry,
    staleTime: 60_000,
  });
}

/** The server rotates the session and CSRF token on sign-in, registration and sign-out. Drop cached user data. */
function onSessionChanged(queryClient: QueryClient, me: Me | null) {
  clearCsrfToken();
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'auth' });
  queryClient.setQueryData(authKeys.me, me);
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: LoginRequest) => apiPost<Me>('/auth/login', body),
    onSuccess: (me) => onSessionChanged(queryClient, me),
  });
}

export function useRegisterStudent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: StudentRegistration) => apiPost<Me>('/auth/register/student', body),
    onSuccess: (me) => onSessionChanged(queryClient, me),
  });
}

export function useRegisterRecruiter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: RecruiterRegistration) => apiPost<Me>('/auth/register/recruiter', body),
    onSuccess: (me) => onSessionChanged(queryClient, me),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<void>('/auth/logout'),
    onSettled: () => onSessionChanged(queryClient, null),
  });
}
