import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/feedback';
import { Card, Page, PageHeader, Stat } from '../../components/layout';
import { formatDate } from '../../lib/format';
import { useMyApplications } from '../applications/api';
import { ApplicationStatusBadge } from '../applications/status';
import { useMe } from '../auth/api';
import { useJobSearch } from '../jobs/api';
import { JobCard, levelName } from '../jobs/components';
import { EMPTY_FILTERS } from '../jobs/filters';
import { useCvs, useSkills } from '../profile/api';

const ACTIVE = new Set(['APPLIED', 'INVITED', 'ASSESSED', 'SHORTLISTED']);

export function StudentDashboardPage() {
  const me = useMe();
  const applications = useMyApplications();
  const cvs = useCvs();
  const skills = useSkills();
  const bestMatches = useJobSearch({ ...EMPTY_FILTERS, sort: 'MATCH' }, true);

  const verified = skills.data?.filter((s) => s.verifiedLevel > 0) ?? [];
  const active = applications.data?.filter((a) => ACTIVE.has(a.status)) ?? [];

  return (
    <Page wide>
      <PageHeader title={`Welcome, ${me.data?.displayName ?? ''}`} description="Your learning evidence, matches and applications in one place." />

      {cvs.data?.length === 0 && (
        <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100">
          Upload a PDF CV before applying.{' '}
          <Link to="/profile" className="font-medium underline">
            Go to your profile
          </Link>
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {applications.data && <Stat label="Active applications" value={active.length} to="/applications" />}
        {skills.data && <Stat label="Verified skills" value={verified.length} to="/profile" />}
        {cvs.data && <Stat label="CVs uploaded" value={cvs.data.length} to="/profile" />}
      </div>

      <div className="mt-8 grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="best-matches">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="best-matches" className="text-lg font-semibold">
              Best matches
            </h2>
            <Link to="/jobs?sort=MATCH" className="text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300">
              All jobs
            </Link>
          </div>
          {bestMatches.isPending ? (
            <LoadingState label="Finding jobs for you…" />
          ) : bestMatches.isError ? (
            <ErrorState error={bestMatches.error} onRetry={() => void bestMatches.refetch()} />
          ) : bestMatches.data.items.length === 0 ? (
            <EmptyState title="No open jobs right now" />
          ) : (
            <ul className="space-y-3">
              {bestMatches.data.items.slice(0, 3).map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold">Verified skills</h2>
            {skills.isPending ? (
              <LoadingState label="Loading skills…" />
            ) : skills.isError ? (
              <ErrorState error={skills.error} onRetry={() => void skills.refetch()} />
            ) : verified.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                No verified skills yet. Passing a platform assessment in{' '}
                <Link to="/learn" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
                  Learn
                </Link>{' '}
                raises your match scores.
              </p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {verified.map((s) => (
                  <li key={s.skillId} className="flex justify-between gap-2">
                    <span>{s.name}</span>
                    <span className="text-slate-600 dark:text-slate-400">{levelName(s.verifiedLevel)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="text-lg font-semibold">Recent applications</h2>
            {applications.isPending ? (
              <LoadingState label="Loading applications…" />
            ) : applications.isError ? (
              <ErrorState error={applications.error} onRetry={() => void applications.refetch()} />
            ) : applications.data.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">You have not applied yet.</p>
            ) : (
              <ul className="mt-2 space-y-3 text-sm">
                {applications.data.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <div className="flex items-start justify-between gap-2">
                      <Link to="/applications" className="font-medium hover:underline">
                        {a.jobTitle}
                      </Link>
                      <ApplicationStatusBadge status={a.status} />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {a.organizationName} · updated {formatDate(a.updatedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </Page>
  );
}
