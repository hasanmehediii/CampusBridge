import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { Button, ConfirmButton, FormAlert, formError, SelectField } from '../../../components/form';
import { Card, Page, PageHeader, Pagination } from '../../../components/layout';
import { deadlineLabel, formatDate, formatDateTime } from '../../../lib/format';
import { ApplicationStatusBadge } from '../../applications/status';
import { JobMeta, matchTone, SkillChips } from '../../jobs/components';
import type { ApplicationStatus } from '../../jobs/types';
import { RECRUITER_PAGE_SIZE, useApplicants, useJobAction, useOrgJob } from './api';
import { JobStatusBadge } from './badges';
import { RequireApprovedOrg } from './RequireApprovedOrg';
import type { RecruiterJob } from './types';

const APPLICATION_STATUSES: ApplicationStatus[] = ['APPLIED', 'INVITED', 'ASSESSED', 'SHORTLISTED', 'OFFERED', 'REJECTED', 'WITHDRAWN'];

export function RecruiterJobDetailPage() {
  return <RequireApprovedOrg>{(orgId) => <JobDetail orgId={orgId} />}</RequireApprovedOrg>;
}

function JobDetail({ orgId }: { orgId: string }) {
  const { jobId = '' } = useParams();
  const job = useOrgJob(orgId, jobId);

  if (job.isPending) {
    return (
      <Page>
        <LoadingState label="Loading job…" />
      </Page>
    );
  }
  if (job.isError) {
    return (
      <Page>
        <PageHeader title="Job" back={{ to: '/recruiter/jobs', label: 'Jobs' }} />
        <ErrorState error={job.error} onRetry={() => void job.refetch()} />
      </Page>
    );
  }
  return (
    <Page wide>
      <PageHeader
        back={{ to: '/recruiter/jobs', label: 'Jobs' }}
        title={job.data.title}
        description={<JobStatusBadge status={job.data.status} />}
        actions={<JobActions orgId={orgId} job={job.data} />}
      />
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1fr_22rem]">
        <Applicants orgId={orgId} jobId={job.data.id} />
        <Card className="self-start">
          <JobMeta job={job.data} />
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Deadline {formatDateTime(job.data.deadline)}
            {job.data.status === 'PUBLISHED' && ` · ${deadlineLabel(job.data.deadline)}`}
          </p>
          {job.data.publishedAt && (
            <p className="text-sm text-slate-600 dark:text-slate-400">Published {formatDate(job.data.publishedAt)}</p>
          )}
          <div className="mt-3">
            {job.data.skills.length > 0 ? (
              <SkillChips skills={job.data.skills} />
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400">No skills listed, so students see no match score.</p>
            )}
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-indigo-700 dark:text-indigo-300">Description</summary>
            <p className="mt-2 text-sm whitespace-pre-line">{job.data.description}</p>
          </details>
        </Card>
      </div>
    </Page>
  );
}

function JobActions({ orgId, job }: { orgId: string; job: RecruiterJob }) {
  const action = useJobAction(orgId, job.id);
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap gap-2">
        {job.status !== 'CLOSED' && (
          <Link
            to={`/recruiter/jobs/${job.id}/edit`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            Edit
          </Link>
        )}
        {job.status === 'DRAFT' && (
          <Button busy={action.isPending} onClick={() => action.mutate('publish')}>
            Publish
          </Button>
        )}
        {job.status !== 'CLOSED' && (
          <ConfirmButton label="Close job" confirmLabel="Close to new applications" busy={action.isPending} onConfirm={() => action.mutate('close')} />
        )}
      </div>
      <FormAlert message={formError(action.error)} />
    </div>
  );
}

function Applicants({ orgId, jobId }: { orgId: string; jobId: string }) {
  const [status, setStatus] = useState<ApplicationStatus | ''>('');
  const [page, setPage] = useState(0);
  const applicants = useApplicants(orgId, jobId, status, page);

  return (
    <section aria-labelledby="applicants-heading">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <h2 id="applicants-heading" className="text-lg font-semibold">
          Applicants
        </h2>
        <div className="w-48">
          <SelectField
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ApplicationStatus | '');
              setPage(0);
            }}
          >
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </SelectField>
        </div>
      </div>
      {applicants.isPending ? (
        <LoadingState label="Loading applicants…" />
      ) : applicants.isError ? (
        <ErrorState error={applicants.error} onRetry={() => void applicants.refetch()} />
      ) : applicants.data.total === 0 ? (
        <EmptyState title={status ? 'No applicants with this status' : 'No applicants yet'} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[34rem] text-sm">
              <caption className="sr-only">Applicants for this job</caption>
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Candidate</th>
                  <th scope="col" className="px-4 py-3 font-medium">Applied</th>
                  <th scope="col" className="px-4 py-3 font-medium">Match</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {applicants.data.items.map((a) => (
                  <tr key={a.id} className="border-t border-slate-200 dark:border-slate-800">
                    <th scope="row" className="px-4 py-3 text-left font-medium">
                      <Link to={`/recruiter/applications/${a.id}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600">
                        {a.studentName}
                      </Link>
                    </th>
                    <td className="px-4 py-3">{formatDate(a.appliedAt)}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {a.matchAvailable && a.matchScore !== null ? (
                        <span className={matchTone(a.matchScore) === 'success' ? 'font-medium text-emerald-700 dark:text-emerald-300' : ''}>
                          {a.matchScore}%
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <ApplicationStatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={applicants.data.page} size={RECRUITER_PAGE_SIZE} total={applicants.data.total} onChange={setPage} />
        </>
      )}
    </section>
  );
}
