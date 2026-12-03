import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { ConfirmButton, FormAlert, formError } from '../../../components/form';
import { Card, Page, PageHeader } from '../../../components/layout';
import { formatDate } from '../../../lib/format';
import { useMyApplications, useWithdraw } from '../api';
import { ApplicationStatusBadge, ApplicationTimeline, statusMeaning } from '../status';
import type { StudentApplication } from '../types';

export function MyApplicationsPage() {
  const applications = useMyApplications();

  return (
    <Page>
      <PageHeader title="Applications" description="Every status change is recorded with its time. Decisions are made by people at each organization." />
      {applications.isPending ? (
        <LoadingState label="Loading your applications…" />
      ) : applications.isError ? (
        <ErrorState error={applications.error} onRetry={() => void applications.refetch()} />
      ) : applications.data.length === 0 ? (
        <EmptyState title="You have not applied to any jobs yet">
          <Link to="/jobs" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
            Browse open jobs
          </Link>
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {applications.data.map((application) => (
            <ApplicationItem key={application.id} application={application} />
          ))}
        </ul>
      )}
    </Page>
  );
}

function ApplicationItem({ application }: { application: StudentApplication }) {
  const withdraw = useWithdraw();
  return (
    <li>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">
              <Link to={`/jobs/${application.jobId}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600">
                {application.jobTitle}
              </Link>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {application.organizationName} · applied {formatDate(application.appliedAt)}
            </p>
          </div>
          <ApplicationStatusBadge status={application.status} />
        </div>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{statusMeaning(application.status)}</p>
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-indigo-300">
            Timeline ({application.events.length} {application.events.length === 1 ? 'entry' : 'entries'})
          </summary>
          <div className="mt-3 pl-2">
            <ApplicationTimeline events={application.events} viewer="student" />
          </div>
        </details>
        {application.withdrawable && (
          <div className="mt-4 space-y-2">
            <FormAlert message={formError(withdraw.error)} />
            <ConfirmButton
              label="Withdraw application"
              confirmLabel="Yes, withdraw"
              busy={withdraw.isPending}
              onConfirm={() => withdraw.mutate(application.id)}
            />
          </div>
        )}
      </Card>
    </li>
  );
}
