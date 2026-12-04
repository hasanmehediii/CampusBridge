import { useParams } from 'react-router-dom';
import { ButtonLink } from '../../../components/ButtonLink';
import { ApiError } from '../../../api/errors';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { Badge } from '../../../components/form';
import { formatDateTime } from '../../../lib/format';
import { formatTemplate } from '../../../lib/i18n';
import { useTracks } from '../../learning/api';
import { ArrowIcon } from '../../learning/components/icons';
import { useAttemptResult } from '../api';
import { formatPercent } from '../logic';
import { useAssessmentText } from '../text';
import type { AttemptResult } from '../types';

/** `/tests/attempts/:attemptId/result`: score, pass or fail, and the evidence a pass created. */
export function AttemptResultPage() {
  const { attemptId = '' } = useParams();
  const text = useAssessmentText();
  const result = useAttemptResult(attemptId);

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">
      {result.isPending ? (
        <LoadingState label={text.attempt.loading} />
      ) : result.isError ? (
        result.error instanceof ApiError && result.error.code === 'ATTEMPT_IN_PROGRESS' ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-slate-700 dark:text-slate-300">{text.result.inProgress}</p>
            <ButtonLink to={`/tests/attempts/${attemptId}`} variant="primary" className="mt-4">
              {text.result.resume}
            </ButtonLink>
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
  const passed = result.outcome === 'PASSED';
  const pending = result.status === 'PENDING';
  const company = result.assessment.type === 'COMPANY';
  const { skill, title, level } = result.assessment;
  const titleIncludesSkill = title.toLowerCase().includes(skill.name.toLowerCase());
  const passMark = result.assessment.passPercent;
  const metrics = [
    { label: text.result.earned, value: result.earned === null ? '—' : `${result.earned} / ${result.possible}` },
    { label: text.result.passMark, value: formatPercent(passMark) },
    { label: text.result.answered, value: `${result.answeredCount} / ${result.questionCount}` },
  ];

  return (
    <article aria-labelledby="result-title">
      <header className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-[#102a28] via-[#103c35] to-[#0b4d40] px-5 py-7 text-white sm:px-8 sm:py-9">
        <div aria-hidden="true" className="bg-cb-grid pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:linear-gradient(to_left,black,transparent_78%)]" />
        <p className="text-xs font-bold tracking-[0.16em] text-emerald-200 uppercase">{text.result.eyebrow}</p>
        <h1 id="result-title" className="mt-2 max-w-3xl text-3xl font-extrabold tracking-tight wrap-break-word sm:text-4xl">
          {title}
        </h1>
        {!titleIncludesSkill && (
          <p className="mt-3 text-sm leading-6 text-emerald-50/90">
            {skill.name}
            {!company && ` · ${formatTemplate(text.skills.level, { n: level })}`}
          </p>
        )}
      </header>

      <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="result-summary" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="result-summary" className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">{text.result.summary}</h2>
            <Badge tone={pending ? 'neutral' : passed ? 'success' : 'warning'}>
              {pending ? text.result.pending : passed ? text.result.passed : text.result.failed}
            </Badge>
          </div>
          {!pending && (
            <div className="grid place-items-center py-6 sm:py-7">
              <ScoreRing percent={Math.max(0, Math.min(100, result.percent))} passMark={passMark} passed={passed} label={text.result.score} />
            </div>
          )}
          <dl className={`grid gap-2 sm:grid-cols-3 sm:gap-3 ${pending ? 'mt-5' : ''}`}>
            {metrics.map(({ label, value }) => (
              <div key={label} className="flex min-w-0 items-baseline justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5 sm:block sm:p-3 dark:bg-slate-950/60">
                <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</dt>
                <dd className="shrink-0 text-lg font-bold text-slate-950 tabular-nums sm:mt-1 dark:text-white">{value}</dd>
              </div>
            ))}
          </dl>
          {result.endedAt && (
            <p className="mt-4 border-t border-slate-200 pt-4 text-sm leading-6 text-slate-600 dark:border-slate-800 dark:text-slate-400">
              {formatTemplate(result.endedBy === 'EXPIRY' ? text.result.expired : text.result.submitted, {
                date: formatDateTime(result.endedAt),
              })}
            </p>
          )}
        </section>
        {company ? (
          <section className={detailsCard}>
            <h2 className={detailsHeading}>{text.result.companyHeading}</h2>
            <p className={detailsBody}>{text.result.companyBody}</p>
            <div className={detailsActions}>
              <ButtonLink to="/skills#invitations">{text.result.backToInvitations}</ButtonLink>
              <ButtonLink to="/applications" variant="secondary">{text.result.myApplications}</ButtonLink>
            </div>
          </section>
        ) : result.evidence ? (
          <section className={`${detailsCard} bg-linear-to-br from-emerald-50 to-white dark:from-emerald-950/45 dark:to-slate-900`}>
            <Badge tone="success">{formatTemplate(text.skills.verified, { n: result.evidence.verifiedLevel })}</Badge>
            <h2 className={`${detailsHeading} mt-4`}>
              {formatTemplate(text.result.evidenceTitle, { skill: result.evidence.skill.name, level: result.evidence.level })}
            </h2>
            <p className={detailsBody}>{text.result.evidenceBody}</p>
            <div className={detailsActions}>
              <ButtonLink to="/jobs">
                {text.result.seeJobs} <ArrowIcon direction="right" className="size-4 shrink-0" />
              </ButtonLink>
              <ButtonLink to="/skills" variant="secondary">{text.result.seeSkills}</ButtonLink>
            </div>
          </section>
        ) : passed || pending ? (
          <section className={detailsCard}>
            <h2 className={detailsHeading}>{text.result.nextSteps}</h2>
            {pending && <p className={detailsBody}>{text.result.pendingBody}</p>}
            <div className={detailsActions}>
              <ButtonLink to="/skills" variant="secondary">{text.result.backToSkills}</ButtonLink>
            </div>
          </section>
        ) : (
          <RetakeCard result={result} />
        )}
      </div>

      {!company && !pending && <p className="mt-5 text-sm leading-6 text-slate-600 dark:text-slate-400">{text.result.fairness}</p>}
    </article>
  );
}

const detailsCard = 'min-w-0 self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900';
const detailsHeading = 'text-xl font-extrabold tracking-tight wrap-break-word text-slate-950 dark:text-white';
const detailsBody = 'mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300';
const detailsActions = 'mt-5 flex flex-wrap gap-2';

function RetakeCard({ result }: { result: AttemptResult }) {
  const text = useAssessmentText();
  const tracks = useTracks();
  const track = tracks.data?.items.find((t) => t.skill.slug === result.assessment.skill.slug);

  return (
    <section className={detailsCard}>
      <h2 className={detailsHeading}>{text.result.nextSteps}</h2>
      <p className={detailsBody}>{text.result.failedBody}</p>
      <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-medium leading-6 text-amber-900 dark:bg-amber-950/35 dark:text-amber-200">
        {result.retakeAvailableAt
          ? formatTemplate(text.result.retakeAt, { date: formatDateTime(result.retakeAvailableAt) })
          : text.result.retakeNow}
      </p>
      <div className={detailsActions}>
        {track && (
          <ButtonLink to={`/learn/tracks/${track.id}`}>
            {text.result.reviewTrack} <ArrowIcon direction="right" className="size-4 shrink-0" />
          </ButtonLink>
        )}
        <ButtonLink to="/skills" variant="secondary">{text.result.backToSkills}</ButtonLink>
      </div>
    </section>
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
    <figure className="relative size-36 shrink-0 sm:size-44">
      <svg viewBox="-4 -4 108 108" className="size-full" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="10"
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        {percent > 0 && (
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
        )}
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
        <span className="text-3xl font-extrabold tracking-tight text-slate-950 tabular-nums sm:text-4xl dark:text-white">
          {formatPercent(percent)}
        </span>
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{label}</span>
      </figcaption>
    </figure>
  );
}
