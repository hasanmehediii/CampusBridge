import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPatch, apiPost, type Page } from '../../../api/client';
import { shouldRetry } from '../../../api/errors';
import type { ApplicationStatus, JobStatus } from '../../jobs/types';
import type { ApplicantSummary, JobInput, RecruiterApplication, RecruiterJob } from './types';

const org = (orgId: string) => `/organizations/${encodeURIComponent(orgId)}`;

export const recruiterJobKeys = {
  all: (orgId: string) => ['recruiter', orgId] as const,
  jobs: (orgId: string, status: JobStatus | '', page: number) => ['recruiter', orgId, 'jobs', status, page] as const,
  job: (orgId: string, jobId: string) => ['recruiter', orgId, 'job', jobId] as const,
  applicants: (orgId: string, jobId: string, status: ApplicationStatus | '', page: number) =>
    ['recruiter', orgId, 'job', jobId, 'applicants', status, page] as const,
  application: (orgId: string, applicationId: string) => ['recruiter', orgId, 'application', applicationId] as const,
};

export const RECRUITER_PAGE_SIZE = 20;

export function applicantCvUrl(orgId: string, applicationId: string): string {
  return `/api/v1${org(orgId)}/applications/${encodeURIComponent(applicationId)}/cv`;
}

export function useOrgJobs(orgId: string, status: JobStatus | '', page: number) {
  const query = new URLSearchParams({ page: String(page), size: String(RECRUITER_PAGE_SIZE) });
  if (status) {
    query.set('status', status);
  }
  return useQuery({
    queryKey: recruiterJobKeys.jobs(orgId, status, page),
    queryFn: ({ signal }) => apiGet<Page<RecruiterJob>>(`${org(orgId)}/jobs?${query.toString()}`, signal),
    retry: shouldRetry,
    placeholderData: keepPreviousData,
  });
}

export function useOrgJob(orgId: string, jobId: string) {
  return useQuery({
    queryKey: recruiterJobKeys.job(orgId, jobId),
    queryFn: ({ signal }) => apiGet<RecruiterJob>(`${org(orgId)}/jobs/${encodeURIComponent(jobId)}`, signal),
    retry: shouldRetry,
  });
}

/** Create (no jobId) or replace a job's fields. */
export function useSaveJob(orgId: string, jobId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JobInput) =>
      jobId
        ? apiPatch<RecruiterJob>(`${org(orgId)}/jobs/${encodeURIComponent(jobId)}`, input)
        : apiPost<RecruiterJob>(`${org(orgId)}/jobs`, input),
    onSuccess: (saved) => {
      queryClient.setQueryData(recruiterJobKeys.job(orgId, saved.id), saved);
      void queryClient.invalidateQueries({ queryKey: recruiterJobKeys.all(orgId) });
      void queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
}

export function useJobAction(orgId: string, jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: 'publish' | 'close') =>
      apiPost<RecruiterJob>(`${org(orgId)}/jobs/${encodeURIComponent(jobId)}/${action}`),
    onSuccess: (saved) => {
      queryClient.setQueryData(recruiterJobKeys.job(orgId, jobId), saved);
      void queryClient.invalidateQueries({ queryKey: recruiterJobKeys.all(orgId) });
      void queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
}

export function useApplicants(orgId: string, jobId: string, status: ApplicationStatus | '', page: number) {
  const query = new URLSearchParams({ page: String(page), size: String(RECRUITER_PAGE_SIZE) });
  if (status) {
    query.set('status', status);
  }
  return useQuery({
    queryKey: recruiterJobKeys.applicants(orgId, jobId, status, page),
    queryFn: ({ signal }) =>
      apiGet<Page<ApplicantSummary>>(`${org(orgId)}/jobs/${encodeURIComponent(jobId)}/applications?${query.toString()}`, signal),
    retry: shouldRetry,
    placeholderData: keepPreviousData,
  });
}

export function useOrgApplication(orgId: string, applicationId: string) {
  return useQuery({
    queryKey: recruiterJobKeys.application(orgId, applicationId),
    queryFn: ({ signal }) =>
      apiGet<RecruiterApplication>(`${org(orgId)}/applications/${encodeURIComponent(applicationId)}`, signal),
    retry: shouldRetry,
  });
}

export function useChangeApplicationStatus(orgId: string, applicationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: ApplicationStatus) =>
      apiPatch<RecruiterApplication>(`${org(orgId)}/applications/${encodeURIComponent(applicationId)}/status`, { status }),
    onSuccess: (saved) => {
      queryClient.setQueryData(recruiterJobKeys.application(orgId, applicationId), saved);
      void queryClient.invalidateQueries({ queryKey: recruiterJobKeys.all(orgId) });
    },
  });
}
