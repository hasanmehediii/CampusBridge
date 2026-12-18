import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPut } from '../../../api/client';
import { shouldRetry } from '../../../api/errors';
import { recruiterJobKeys } from '../jobs/api';
import type {
  CompanyQuestionInput,
  CompanyResult,
  CompanyTestDetail,
  CompanyTestInput,
  CompanyTestSummary,
  InviteInput,
} from './types';

const tests = (orgId: string) => `/organizations/${encodeURIComponent(orgId)}/assessments`;
const test = (orgId: string, testId: string) => `${tests(orgId)}/${encodeURIComponent(testId)}`;

export const companyTestKeys = {
  all: (orgId: string) => ['recruiter', orgId, 'tests'] as const,
  list: (orgId: string) => [...companyTestKeys.all(orgId), 'list'] as const,
  detail: (orgId: string, testId: string) => [...companyTestKeys.all(orgId), 'detail', testId] as const,
  results: (orgId: string, testId: string) => [...companyTestKeys.all(orgId), 'results', testId] as const,
  application: (orgId: string, applicationId: string) =>
    [...companyTestKeys.all(orgId), 'application', applicationId] as const,
};

export function useCompanyTests(orgId: string, enabled = true) {
  return useQuery({
    queryKey: companyTestKeys.list(orgId),
    queryFn: ({ signal }) => apiGet<CompanyTestSummary[]>(tests(orgId), signal),
    retry: shouldRetry,
    enabled,
  });
}

export function useCompanyTest(orgId: string, testId: string) {
  return useQuery({
    queryKey: companyTestKeys.detail(orgId, testId),
    queryFn: ({ signal }) => apiGet<CompanyTestDetail>(test(orgId, testId), signal),
    retry: shouldRetry,
  });
}

export function useCompanyTestResults(orgId: string, testId: string) {
  return useQuery({
    queryKey: companyTestKeys.results(orgId, testId),
    queryFn: ({ signal }) => apiGet<CompanyResult[]>(`${test(orgId, testId)}/results`, signal),
    retry: shouldRetry,
  });
}

/** The organization's invitations for one application, for the applicant page. */
export function useApplicationInvitations(orgId: string, applicationId: string) {
  return useQuery({
    queryKey: companyTestKeys.application(orgId, applicationId),
    queryFn: ({ signal }) =>
      apiGet<CompanyResult[]>(
        `/organizations/${encodeURIComponent(orgId)}/applications/${encodeURIComponent(applicationId)}/invitations`,
        signal,
      ),
    retry: shouldRetry,
  });
}

function useStoreDetail(orgId: string) {
  const queryClient = useQueryClient();
  return (saved: CompanyTestDetail) => {
    queryClient.setQueryData(companyTestKeys.detail(orgId, saved.id), saved);
    void queryClient.invalidateQueries({ queryKey: companyTestKeys.list(orgId) });
  };
}

/** Create (no testId) or edit a draft's settings. */
export function useSaveCompanyTest(orgId: string, testId?: string) {
  const store = useStoreDetail(orgId);
  return useMutation({
    mutationFn: (input: CompanyTestInput) =>
      testId
        ? apiPut<CompanyTestDetail>(test(orgId, testId), input)
        : apiPost<CompanyTestDetail>(tests(orgId), input),
    onSuccess: store,
  });
}

export function useSaveQuestions(orgId: string, testId: string) {
  const store = useStoreDetail(orgId);
  return useMutation({
    mutationFn: (questions: CompanyQuestionInput[]) =>
      apiPut<CompanyTestDetail>(`${test(orgId, testId)}/questions`, { questions }),
    onSuccess: store,
  });
}

export function usePublishCompanyTest(orgId: string, testId: string) {
  const store = useStoreDetail(orgId);
  return useMutation({
    mutationFn: () => apiPost<CompanyTestDetail>(`${test(orgId, testId)}/publish`),
    onSuccess: store,
  });
}

/** Invites applicants; their applications move to INVITED, so applicant views are refreshed too. */
export function useInviteToTest(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ testId, ...input }: InviteInput & { testId: string }) =>
      apiPost<CompanyResult[]>(`${test(orgId, testId)}/invitations`, input),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: companyTestKeys.all(orgId) }),
      queryClient.invalidateQueries({ queryKey: recruiterJobKeys.all(orgId) }),
    ]),
  });
}
