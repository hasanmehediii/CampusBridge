import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../../../api/errors';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { formatDateTime } from '../../../lib/format';
import { formatTemplate } from '../../../lib/i18n';
import { useTracks } from '../../learning/api';
import { useAttemptResult } from '../api';
import { formatPercent } from '../logic';
import { useAssessmentText } from '../text';
import type { AttemptResult } from '../types';

const linkClass =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700';
const primaryLink = `${linkClass} bg-emerald-800 text-white shadow-xs hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400`;
const secondaryLink = `${linkClass} border border-slate-300 bg-white text-slate-800 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800`;

/** `/tests/attempts/:attemptId/result`: score, pass or fail, and the evidence a pass created. */
export function AttemptResultPage() {
  const { attemptId = '' } = useParams();
  const text = useAssessmentText();
  const result = useAttemptResult(attemptId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      {result.isPending ? (
        <LoadingState label={text.attempt.loading} />
      ) : result.isError ? (
        result.error instanceof ApiError && result.error.code === 'ATTEMPT_IN_PROGRESS' ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-slate-700 dark:text-slate-300">{text.result.inProgress}</p>
            <Link to={`/tests/attempts/${attemptId}`} className={`${primaryLink} mt-4`}>
              {text.result.resume}
            </Link>
          </div>
        ) : (
          <ErrorState error={result.error} onRetry={() => void result.refetch()} />
        )
      ) : (
        <ResultView result={result.data} />
      )}
    </div>
  );
}

function ResultView({ result }: { result: AttemptResult }) {
  const text = useAssessmentText();
  const tracks = useTracks();
  const track = tracks.data?.items.find((t) => t.skill.slug === result.assessment.skill.slug);
  const passed = result.outcome === 'PASSED';
  const pending = result.status === 'PENDING';
  const company = result.assessment.type === 'COMPANY';
  const percent = Math.max(0, Math.min(100, result.percent));
  const passMark = result.assessment.passPercent;

  return (
    <article aria-labelledby="result-title">
      <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
        {text.result.eyebrow} · {result.assessment.skill.name}
      </p>
      <h1
        id="result-title"
        className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white"
      >
        {result.assessment.title}
      </h1>

      <section
        className={`mt-6 overflow-hidden rounded-3xl border p-6 shadow-xs sm:p-8 ${
          passed
            ? 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-800/70 dark:from-emerald-950/50 dark:to-teal-950/40'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center gap-6">
          <ScoreRing percent={percent} passMark={passMark} passed={passed} label={text.result.score} />
          <div className="min-w-0 flex-1">
            <p
              className={`text-2xl font-extrabold ${
                passed ? 'text-emerald-800 dark:text-emerald-300' : 'text-slate-900 dark:text-white'
              }`}
            >
              {pending ? text.result.pending : passed ? text.result.passed : text.result.failed}
            </p>
            <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-400">
              <li>
                {formatTemplate(text.result.earned, {
                  earned: result.earned ?? 0,
                  possible: result.possible,
                })}{' '}
                · {formatTemplate(text.result.passMark, { n: passMark })}
              </li>
              <li>
                {formatTemplate(text.result.answered, {
                  n: result.answeredCount,
                  total: result.questionCount,
                })}
              </li>
              {result.endedAt && (
                <li>
                  {result.endedBy === 'EXPIRY'
                    ? formatTemplate(text.result.expired, {
                        date: formatDateTime(result.endedAt),
                      })
                    : formatTemplate(text.result.submitted, {
                        date: formatDateTime(result.endedAt),
                      })}
                </li>
              )}
            </ul>
          </div>
        </div>
      </section>

      {company ? (
        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-slate-700 dark:text-slate-300">{text.result.companyBody}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/skills#invitations" className={primaryLink}>
              {text.result.backToInvitations}
            </Link>
            <Link to="/applications" className={secondaryLink}>
              {text.result.myApplications}
            </Link>
          </div>
        </section>
      ) : result.evidence ? (
        <section className="mt-6 rounded-3xl border border-emerald-300 bg-white p-6 shadow-xs dark:border-emerald-700 dark:bg-slate-900">
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-lg font-extrabold text-white dark:bg-emerald-500 dark:text-slate-950"
            >
              L{result.evidence.verifiedLevel}
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                {formatTemplate(text.result.evidenceTitle, {
                  skill: result.evidence.skill.name,
                  level: result.evidence.level,
                })}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{text.result.evidenceBody}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/jobs" className={primaryLink}>
                  {text.result.seeJobs}
                </Link>
                <Link to="/skills" className={secondaryLink}>
                  {text.result.seeSkills}
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        !passed &&
        !pending && (
          <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-slate-700 dark:text-slate-300">{text.result.failedBody}</p>
            <p className="mt-1 text-sm font-medium text-amber-800 dark:text-amber-300">
              {result.retakeAvailableAt
                ? formatTemplate(text.result.retakeAt, {
                    date: formatDateTime(result.retakeAvailableAt),
                  })
                : text.result.retakeNow}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {track && (
                <Link to={`/learn/tracks/${track.id}`} className={primaryLink}>
                  {text.result.reviewTrack}
                </Link>
              )}
              <Link to="/skills" className={secondaryLink}>
                {text.result.backToSkills}
              </Link>
            </div>
          </section>
        )
      )}

      {!company && <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">{text.result.fairness}</p>}
    </article>
  );
}

/** A circular score with a tick at the pass mark. */
function ScoreRing({
  percent,
  passMark,
  passed,
  label,
}: {
  percent: number;
  passMark: number;
  passed: boolean;
  label: string;
}) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const angle = (passMark / 100) * 2 * Math.PI - Math.PI / 2;
  const tickInner = {
    x: 50 + 36 * Math.cos(angle),
    y: 50 + 36 * Math.sin(angle),
  };
  const tickOuter = {
    x: 50 + 52 * Math.cos(angle),
    y: 50 + 52 * Math.sin(angle),
  };
  return (
    <figure className="relative size-32 shrink-0">
      <svg viewBox="-4 -4 108 108" className="size-full" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="10"
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(percent / 100) * circumference} ${circumference}`}
          transform="rotate(-90 50 50)"
          className={passed ? 'stroke-emerald-600 dark:stroke-emerald-400' : 'stroke-amber-500 dark:stroke-amber-400'}
        />
        <line
          x1={tickInner.x}
          y1={tickInner.y}
          x2={tickOuter.x}
          y2={tickOuter.y}
          strokeWidth="2.5"
          className="stroke-slate-700 dark:stroke-slate-300"
        />
      </svg>
      <figcaption className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-slate-950 tabular-nums dark:text-white">
          {formatPercent(percent)}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
      </figcaption>
    </figure>
  );
}
