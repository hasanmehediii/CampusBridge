/**
 * Pure helpers for the test workspace and the skills page. The server owns the deadline; the client only counts
 * down to it, corrected by the offset between the server's clock and this device's.
 */
import type { AttemptQuestion, StudentInvitation, StudentStanding } from './types';

/** Server time minus device time, measured when the attempt arrived. */
export function clockOffsetMs(serverNowIso: string, receivedAtMs: number): number {
  const server = Date.parse(serverNowIso);
  return Number.isNaN(server) ? 0 : server - receivedAtMs;
}

/** Milliseconds left until the deadline, never negative. */
export function remainingMs(deadlineIso: string, deviceNowMs: number, offsetMs: number): number {
  return Math.max(0, Date.parse(deadlineIso) - (deviceNowMs + offsetMs));
}

/** `m:ss`, or `h:mm:ss` from one hour. Rounds up, so the clock shows 0:00 only when time is really up. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${ss}` : `${minutes}:${ss}`;
}

export type TimerTone = 'normal' | 'warning' | 'danger';

export function timerTone(ms: number): TimerTone {
  if (ms <= 60_000) return 'danger';
  if (ms <= 5 * 60_000) return 'warning';
  return 'normal';
}

/** The minute marks announced to screen readers, so the countdown is not read out every second. */
export function announcementFor(previousMs: number, currentMs: number): 5 | 1 | null {
  if (previousMs > 5 * 60_000 && currentMs <= 5 * 60_000 && currentMs > 60_000) return 5;
  if (previousMs > 60_000 && currentMs <= 60_000 && currentMs > 0) return 1;
  return null;
}

export function answeredCount(questions: AttemptQuestion[], answers: Record<string, string>): number {
  return questions.filter((q) => Boolean(answers[q.id])).length;
}

/** The saved choices the server sent, keyed by question id. */
export function initialAnswers(questions: AttemptQuestion[]): Record<string, string> {
  const answers: Record<string, string> = {};
  for (const q of questions) {
    if (q.selectedOptionKey) {
      answers[q.id] = q.selectedOptionKey;
    }
  }
  return answers;
}

export type TestAction =
  | { kind: 'start' }
  | { kind: 'resume'; attemptId: string }
  | { kind: 'passed'; attemptId: string | null }
  | { kind: 'retake'; attemptId: string | null }
  | { kind: 'cooldown'; until: string; attemptId: string | null };

/** What the skills page offers for one test. */
export function testAction(standing: StudentStanding, nowMs: number = Date.now()): TestAction {
  switch (standing.state) {
    case 'IN_PROGRESS':
      return standing.openAttemptId ? { kind: 'resume', attemptId: standing.openAttemptId } : { kind: 'start' };
    case 'PASSED':
      return { kind: 'passed', attemptId: standing.lastAttemptId };
    case 'FAILED':
      return standing.retakeAvailableAt && Date.parse(standing.retakeAvailableAt) > nowMs
        ? {
            kind: 'cooldown',
            until: standing.retakeAvailableAt,
            attemptId: standing.lastAttemptId,
          }
        : { kind: 'retake', attemptId: standing.lastAttemptId };
    default:
      return { kind: 'start' };
  }
}

export type InvitationAction =
  | { kind: 'start' }
  | { kind: 'resume'; attemptId: string }
  | { kind: 'result'; attemptId: string }
  | { kind: 'expired' };

/** What the skills page offers for one company test invitation. One attempt only, so never a retake. */
export function invitationAction(invitation: StudentInvitation, nowMs: number = Date.now()): InvitationAction {
  if (invitation.attemptId) {
    return invitation.attemptStatus === 'IN_PROGRESS'
      ? { kind: 'resume', attemptId: invitation.attemptId }
      : { kind: 'result', attemptId: invitation.attemptId };
  }
  if (invitation.status === 'EXPIRED' || (invitation.expiresAt !== null && Date.parse(invitation.expiresAt) <= nowMs)) {
    return { kind: 'expired' };
  }
  return { kind: 'start' };
}

/** Whole minutes for a duration in seconds, at least 1. */
export function minutesOf(seconds: number): number {
  return Math.max(1, Math.round(seconds / 60));
}

/** Percent with at most one decimal, without a trailing `.0`. */
export function formatPercent(value: number): string {
  return `${Number.isInteger(value) ? value : Math.round(value * 10) / 10}%`;
}
