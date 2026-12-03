import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../../../api/errors';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { Button, FormAlert, formError, SelectField } from '../../../components/form';
import { Card, Page, PageHeader } from '../../../components/layout';
import { deadlineLabel, formatDate, formatDateTime } from '../../../lib/format';
import { ApplicationStatusBadge, statusMeaning } from '../../applications/status';
import { useMe } from '../../auth/api';
import { useCvs } from '../../profile/api';
import { useApply, useJob, useJobMatch } from '../api';
import { JobMeta, MatchBadge, MatchBreakdown, SkillChips } from '../components';
import type { PublicJob } from '../types';

export function JobDetailPage() {
  const { jobId = '' } = useParams();
  const isStudent = useMe().data?.role === 'STUDENT';
  const job = useJob(jobId);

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
        <PageHeader title="Job" back={{ to: '/jobs', label: 'All jobs' }} />
        <ErrorState error={job.error} onRetry={job.error instanceof ApiError && job.error.status === 404 ? undefined : () => void job.refetch()} />
      </Page>
    );
  }

  const data = job.data;
  return (
    <Page>
      <PageHeader
        back={{ to: '/jobs', label: 'All jobs' }}
        title={data.title}
        description={
          <>
            <span className="font-medium text-slate-800 dark:text-slate-200">{data.organizationName}</span>
            {data.organizationWebsite && (
              <>
                {' · '}
                <a href={data.organizationWebsite} target="_blank" rel="noopener noreferrer" className="text-indigo-700 hover:underline dark:text-indigo-300">
                  Website
                </a>
              </>
            )}
          </>
        }
        actions={<MatchBadge match={data.match} />}
      />
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card>
            <JobMeta job={data} />
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Posted {formatDate(data.publishedAt)} · {deadlineLabel(data.deadline)} (deadline {formatDateTime(data.deadline)})
            </p>
            <div className="mt-4">
              <SkillChips skills={data.skills} />
            </div>
            <h2 className="mt-6 text-lg font-semibold">About the role</h2>
            <p className="mt-2 whitespace-pre-line text-slate-800 dark:text-slate-200">{data.description}</p>
          </Card>
          {isStudent && <MatchCard jobId={data.id} />}
        </div>
        {isStudent && <ApplyCard job={data} />}
      </div>
    </Page>
  );
}

function MatchCard({ jobId }: { jobId: string }) {
  const match = useJobMatch(jobId, true);
  return (
    <Card>
      <h2 className="text-lg font-semibold">Your match</h2>
      <div className="mt-3">
        {match.isPending ? (
          <LoadingState label="Calculating your match…" />
        ) : match.isError ? (
          <ErrorState error={match.error} onRetry={() => void match.refetch()} />
        ) : (
          <MatchBreakdown match={match.data} showLearning />
        )}
      </div>
    </Card>
  );
}

function ApplyCard({ job }: { job: PublicJob }) {
  const cvs = useCvs();
  const apply = useApply(job.id);
  const [chosen, setChosen] = useState('');

  if (job.applicationStatus) {
    return (
      <Card className="self-start">
        <h2 className="text-lg font-semibold">Your application</h2>
        <p className="mt-2">
          <ApplicationStatusBadge status={job.applicationStatus} />
        </p>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{statusMeaning(job.applicationStatus)}</p>
        <Link to="/applications" className="mt-4 inline-block text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300">
          View the timeline
        </Link>
      </Card>
    );
  }

  const cvId = chosen || cvs.data?.[0]?.id || '';
  return (
    <Card className="self-start">
      <h2 className="text-lg font-semibold">Apply</h2>
      {cvs.isPending ? (
        <LoadingState label="Loading your CVs…" />
      ) : cvs.isError ? (
        <ErrorState error={cvs.error} onRetry={() => void cvs.refetch()} />
      ) : cvs.data.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Upload a PDF CV first.{' '}
          <Link to="/profile" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
            Go to your profile
          </Link>
        </p>
      ) : (
        <form
          className="mt-3 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            apply.mutate(cvId);
          }}
        >
          <SelectField label="CV to send" value={cvId} onChange={(e) => setChosen(e.target.value)}>
            {cvs.data.map((cv) => (
              <option key={cv.id} value={cv.id}>
                {cv.fileName}
              </option>
            ))}
          </SelectField>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            The organization sees this CV, your profile without CGPA, and your verified skills. Your application keeps this CV
            and the job requirements as they are now.
          </p>
          <FormAlert message={formError(apply.error)} />
          <Button type="submit" busy={apply.isPending} className="w-full">
            {apply.isPending ? 'Submitting…' : 'Submit application'}
          </Button>
        </form>
      )}
    </Card>
  );
}
