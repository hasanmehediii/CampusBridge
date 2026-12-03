import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { Page, PageHeader, Pagination } from '../../../components/layout';
import { deadlineLabel, formatDate } from '../../../lib/format';
import type { JobStatus } from '../../jobs/types';
import { RECRUITER_PAGE_SIZE, useOrgJobs } from './api';
import { JobStatusBadge } from './badges';
import { RequireApprovedOrg } from './RequireApprovedOrg';

const TABS: { value: JobStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Drafts' },
  { value: 'CLOSED', label: 'Closed' },
];

export function RecruiterJobsPage() {
  return <RequireApprovedOrg>{(orgId) => <JobsList orgId={orgId} />}</RequireApprovedOrg>;
}

function JobsList({ orgId }: { orgId: string }) {
  const [status, setStatus] = useState<JobStatus | ''>('');
  const [page, setPage] = useState(0);
  const jobs = useOrgJobs(orgId, status, page);

  return (
    <Page wide>
      <PageHeader
        title="Jobs"
        description="Create drafts, publish them to students and review applicants."
        actions={
          <Link
            to="/recruiter/jobs/new"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            New job
          </Link>
        }
      />
      <div role="group" aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            aria-pressed={status === tab.value}
            onClick={() => {
              setStatus(tab.value);
              setPage(0);
            }}
            className="rounded-full border border-slate-300 px-3 py-1 text-sm aria-pressed:border-indigo-600 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-800 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:aria-pressed:bg-indigo-950 dark:aria-pressed:text-indigo-200"
          >
            {tab.label}
          </button>
        ))}
      </div>
      {jobs.isPending ? (
        <LoadingState label="Loading jobs…" />
      ) : jobs.isError ? (
        <ErrorState error={jobs.error} onRetry={() => void jobs.refetch()} />
      ) : jobs.data.total === 0 ? (
        <EmptyState title={status ? 'No jobs with this status' : 'No jobs yet'}>
          {!status && (
            <Link to="/recruiter/jobs/new" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
              Create your first job
            </Link>
          )}
        </EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[40rem] text-sm">
              <caption className="sr-only">Your organization's jobs</caption>
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Title</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Deadline</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Applicants</th>
                </tr>
              </thead>
              <tbody>
                {jobs.data.items.map((job) => (
                  <tr key={job.id} className="border-t border-slate-200 dark:border-slate-800">
                    <th scope="row" className="px-4 py-3 text-left font-medium">
                      <Link to={`/recruiter/jobs/${job.id}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600">
                        {job.title}
                      </Link>
                      <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{job.location}</span>
                    </th>
                    <td className="px-4 py-3">
                      <JobStatusBadge status={job.status} />
                    </td>
                    <td className="px-4 py-3">
                      {formatDate(job.deadline)}
                      {job.status === 'PUBLISHED' && (
                        <span className="block text-xs text-slate-500 dark:text-slate-400">{deadlineLabel(job.deadline)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{job.applicationCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={jobs.data.page} size={RECRUITER_PAGE_SIZE} total={jobs.data.total} onChange={setPage} />
        </>
      )}
    </Page>
  );
}
