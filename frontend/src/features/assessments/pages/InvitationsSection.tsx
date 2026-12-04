import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorState } from '../../../components/feedback';
import { Badge, Button, FormAlert, formError } from '../../../components/form';
import { formatDateTime } from '../../../lib/format';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { useInvitations, useStartAttempt } from '../api';
import { formatPercent, invitationAction, minutesOf } from '../logic';
import { useAssessmentText } from '../text';
import type { StudentInvitation } from '../types';

const linkButton =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700';
const primaryLink = `${linkButton} bg-emerald-800 text-white shadow-xs hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400`;
const secondaryLink = `${linkButton} border border-slate-300 bg-white text-slate-800 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800`;

/**
 * Company tests the student was invited to, on `/skills#invitations`. Shown only when there is at least one, so
 * students who have not been invited see the page as before.
 */
export function InvitationsSection() {
  const text = useAssessmentText();
  const invitations = useInvitations();
  if (invitations.isPending || (invitations.isSuccess && invitations.data.length === 0)) {
    return null;
  }
  return (
    <section id="invitations" aria-labelledby="invitations-heading" className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h2 id="invitations-heading" className="text-xl font-bold text-slate-950 dark:text-white">
        {text.invites.heading}
      </h2>
      <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400">{text.invites.intro}</p>
      <div className="mt-4">
        {invitations.isError ? (
          <ErrorState error={invitations.error} onRetry={() => void invitations.refetch()} />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {invitations.data.map((invitation) => (
              <li key={invitation.id}>
                <InvitationCard invitation={invitation} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function InvitationCard({ invitation }: { invitation: StudentInvitation }) {
  const text = useAssessmentText();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const start = useStartAttempt();
  const [confirming, setConfirming] = useState(false);
  const action = invitationAction(invitation);
  const headingId = `invitation-${invitation.id}`;
  const graded = invitation.outcome === 'PASSED' || invitation.outcome === 'FAILED';

  const begin = () =>
    start.mutate(invitation.assessmentId, {
      onSuccess: (attempt) => void navigate(`/tests/attempts/${attempt.id}`),
    });

  return (
    <article
      aria-labelledby={headingId}
      className="flex h-full flex-col rounded-3xl border border-indigo-200/80 bg-white p-5 shadow-xs dark:border-indigo-900/70 dark:bg-slate-900"
    >
      <p className="text-xs font-semibold tracking-wider text-indigo-700 uppercase dark:text-indigo-300">
        {invitation.jobTitle
          ? formatTemplate(text.invites.forJob, { org: invitation.organizationName, job: invitation.jobTitle })
          : invitation.organizationName}
      </p>
      <h3 id={headingId} className="mt-1.5 font-bold text-slate-950 dark:text-white">
        {invitation.title}
      </h3>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
        <li>{invitation.skill.name}</li>
        <li>{formatTemplate(text.skills.minutes, { n: minutesOf(invitation.durationSeconds) })}</li>
        <li>{formatTemplate(text.skills.questions, { n: invitation.questionCount })}</li>
        <li>{formatTemplate(text.skills.passMark, { n: invitation.passPercent })}</li>
      </ul>

      <div className="mt-3 text-sm">
        {action.kind === 'start' && invitation.expiresAt && (
          <p className="font-medium text-amber-800 dark:text-amber-300">
            {formatTemplate(text.invites.startBy, { date: formatDateTime(invitation.expiresAt) })}
          </p>
        )}
        {action.kind === 'expired' && invitation.expiresAt && (
          <p className="text-slate-500 dark:text-slate-400">
            {formatTemplate(text.invites.expired, { date: formatDateTime(invitation.expiresAt) })}
          </p>
        )}
        {action.kind === 'resume' && <Badge tone="info">{text.invites.inProgress}</Badge>}
        {action.kind === 'result' && !graded && (
          <p className="text-slate-600 dark:text-slate-400">{text.invites.grading}</p>
        )}
        {graded && invitation.percent !== null && (
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900 dark:text-white">
              {formatTemplate(text.invites.score, { score: formatPercent(invitation.percent) })}
            </span>
            <Badge tone={invitation.outcome === 'PASSED' ? 'success' : 'neutral'}>
              {invitation.outcome === 'PASSED' ? text.invites.passed : text.invites.failed}
            </Badge>
          </p>
        )}
      </div>

      <div className="mt-auto pt-5">
        {confirming ? (
          <div
            role="group"
            aria-label={text.skills.beforeTitle}
            className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm dark:border-emerald-800/70 dark:bg-emerald-950/30"
          >
            <p className="font-semibold text-slate-950 dark:text-white">{text.skills.beforeTitle}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700 dark:text-slate-300">
              <li>{formatTemplate(text.skills.beforeTimer, { n: minutesOf(invitation.durationSeconds) })}</li>
              <li>{text.skills.beforeSave}</li>
              <li>{text.invites.beforeOnce}</li>
            </ul>
            <FormAlert message={start.isError ? formError(start.error, lang) : null} />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button autoFocus busy={start.isPending} onClick={begin}>
                {text.skills.startNow}
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                {text.skills.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {action.kind === 'start' && <Button onClick={() => setConfirming(true)}>{text.invites.start}</Button>}
            {action.kind === 'resume' && (
              <Link to={`/tests/attempts/${action.attemptId}`} className={primaryLink}>
                {text.skills.resume}
              </Link>
            )}
            {action.kind === 'result' && (
              <Link to={`/tests/attempts/${action.attemptId}/result`} className={secondaryLink}>
                {text.skills.viewResult}
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
