import { Badge, type BadgeTone } from '../../components/form';
import { formatDateTime } from '../../lib/format';
import type { ApplicationEvent, ApplicationStatus } from './types';

const STATUS: Record<ApplicationStatus, { label: string; tone: BadgeTone; meaning: string }> = {
  APPLIED: { label: 'Applied', tone: 'info', meaning: 'The organization has your application.' },
  INVITED: { label: 'Invited to test', tone: 'info', meaning: 'You were invited to a company assessment.' },
  ASSESSED: { label: 'Assessed', tone: 'info', meaning: 'Your company assessment was graded.' },
  SHORTLISTED: { label: 'Shortlisted', tone: 'success', meaning: 'The organization shortlisted you.' },
  OFFERED: { label: 'Offered', tone: 'success', meaning: 'The organization made you an offer.' },
  REJECTED: { label: 'Not selected', tone: 'danger', meaning: 'The organization did not move forward.' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'neutral', meaning: 'You withdrew this application.' },
};

export function statusLabel(status: ApplicationStatus): string {
  return STATUS[status].label;
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>;
}

/** One sentence describing a history entry, from the student's or recruiter's point of view. */
export function describeEvent(event: ApplicationEvent, viewer: 'student' | 'recruiter'): string {
  if (event.fromStatus === null) {
    return viewer === 'student' ? 'You applied.' : 'The candidate applied.';
  }
  const who =
    event.actor === 'APPLICANT'
      ? viewer === 'student'
        ? 'You'
        : 'The candidate'
      : viewer === 'student'
        ? 'The organization'
        : 'Your organization';
  if (event.toStatus === 'WITHDRAWN') {
    return `${who} withdrew the application.`;
  }
  return `${who} changed the status to ${STATUS[event.toStatus].label.toLowerCase()}.`;
}

/** Ordered status history, oldest first. */
export function ApplicationTimeline({ events, viewer }: { events: ApplicationEvent[]; viewer: 'student' | 'recruiter' }) {
  return (
    <ol className="space-y-3 border-l-2 border-slate-200 pl-4 dark:border-slate-700">
      {events.map((event, index) => (
        <li key={`${event.createdAt}-${index}`} className="relative">
          <span
            aria-hidden="true"
            className="absolute top-1.5 -left-[1.4rem] size-2.5 rounded-full bg-indigo-600 ring-4 ring-white dark:bg-indigo-400 dark:ring-slate-900"
          />
          <p className="text-sm">
            <ApplicationStatusBadge status={event.toStatus} />{' '}
            <span className="text-slate-700 dark:text-slate-300">{describeEvent(event, viewer)}</span>
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
          </p>
        </li>
      ))}
    </ol>
  );
}

export function statusMeaning(status: ApplicationStatus): string {
  return STATUS[status].meaning;
}
