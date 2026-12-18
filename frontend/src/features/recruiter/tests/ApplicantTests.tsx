import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { Button, FormAlert, formError, SelectField, TextField } from '../../../components/form';
import { Card } from '../../../components/layout';
import { formatDateTime, fromLocalInputValue, toLocalInputValue } from '../../../lib/format';
import type { RecruiterApplication } from '../jobs/types';
import { useApplicationInvitations, useCompanyTests, useInviteToTest } from './api';
import { InvitationStatusBadge } from './badges';
import type { CompanyTestSummary } from './types';

const DAY_MS = 86_400_000;
const linkClass = 'font-medium text-indigo-700 hover:underline dark:text-indigo-300';

export function ApplicantTests({ orgId, application }: { orgId: string; application: RecruiterApplication }) {
  const canInvite = application.status === 'APPLIED' || application.status === 'SHORTLISTED' || application.status === 'INVITED';
  const invitations = useApplicationInvitations(orgId, application.id);
  const tests = useCompanyTests(orgId, canInvite);
  const published = tests.data?.filter((test) => test.status === 'PUBLISHED') ?? [];
  const available = published.filter((test) => !invitations.data?.some((invitation) => invitation.assessmentId === test.id));

  return (
    <Card>
      <h2 className="text-lg font-semibold">Company tests</h2>
      <div className="mt-3 space-y-4">
        {invitations.isPending ? (
          <LoadingState label="Loading invitations…" />
        ) : invitations.isError ? (
          <ErrorState error={invitations.error} onRetry={() => void invitations.refetch()} />
        ) : invitations.data.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">No tests have been sent for this application.</p>
        ) : (
          <ul className="divide-y divide-slate-200 text-sm dark:divide-slate-700">
            {invitations.data.map((invitation) => (
              <li key={invitation.invitationId} className="space-y-1 py-2 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/recruiter/tests/${invitation.assessmentId}/results`} className={linkClass}>
                    {invitation.assessmentTitle}
                  </Link>
                  <InvitationStatusBadge status={invitation.status} />
                </div>
                {invitation.expiresAt && (
                  <p className="text-slate-600 dark:text-slate-400">
                    Start by <time dateTime={invitation.expiresAt}>{formatDateTime(invitation.expiresAt)}</time>
                  </p>
                )}
                {invitation.percent !== null && <p className="font-medium">Score: {invitation.percent}%</p>}
              </li>
            ))}
          </ul>
        )}
        {canInvite && invitations.isSuccess && (
          tests.isPending ? <LoadingState label="Loading published tests…" /> :
          tests.isError ? <ErrorState error={tests.error} onRetry={() => void tests.refetch()} /> :
          published.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              <Link to="/recruiter/tests" className={linkClass}>Publish a test</Link> before inviting this candidate.
            </p>
          ) : (
            <InvitationForm orgId={orgId} applicationId={application.id} tests={available} />
          )
        )}
      </div>
    </Card>
  );
}

function InvitationForm({ orgId, applicationId, tests }: { orgId: string; applicationId: string; tests: CompanyTestSummary[] }) {
  const invite = useInviteToTest(orgId);
  const [testId, setTestId] = useState('');
  const [deadline, setDeadline] = useState(() => toLocalInputValue(new Date(Date.now() + 3 * DAY_MS).toISOString()));
  const [deadlineError, setDeadlineError] = useState<string>();
  const selected = tests.some((test) => test.id === testId) ? testId : '';
  const sent = invite.data?.some((invitation) => invitation.applicationId === applicationId);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || invite.isPending) return;
    const expiresAt = fromLocalInputValue(deadline);
    const now = Date.now();
    if (!expiresAt || Date.parse(expiresAt) <= now || Date.parse(expiresAt) > now + 30 * DAY_MS) {
      setDeadlineError('Choose a start deadline within the next 30 days.');
      return;
    }
    setDeadlineError(undefined);
    invite.mutate({ testId: selected, applicationIds: [applicationId], expiresAt }, {
      onSuccess: (results) => {
        if (results.some((invitation) => invitation.applicationId === applicationId)) setTestId('');
      },
    });
  }

  return (
    <div className="space-y-3">
      {invite.isSuccess && sent && <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Invitation sent.</p>}
      <FormAlert message={invite.isSuccess && !sent ? 'This candidate already has an invitation to that test for another application.' : formError(invite.error)} />
      {tests.length === 0 ? (
        <p className="text-sm text-slate-600 dark:text-slate-400">This candidate has been invited to all published tests for this application.</p>
      ) : (
        <form className="space-y-3" onSubmit={submit}>
          <SelectField label="Published test" value={selected} required disabled={invite.isPending} onChange={(event) => {
            invite.reset();
            setTestId(event.target.value);
          }}>
            <option value="">Choose a test</option>
            {tests.map((test) => <option key={test.id} value={test.id}>{test.title}</option>)}
          </SelectField>
          <TextField
            label="Start deadline"
            type="datetime-local"
            hint="Local time. The candidate must start by this deadline."
            value={deadline}
            error={deadlineError}
            required
            disabled={invite.isPending}
            onChange={(event) => {
              setDeadlineError(undefined);
              setDeadline(event.target.value);
            }}
          />
          <Button type="submit" disabled={!selected} busy={invite.isPending}>Invite to test</Button>
        </form>
      )}
    </div>
  );
}
