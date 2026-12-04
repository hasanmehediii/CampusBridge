import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHero } from '../../../components/PageHero';
import { ButtonLink } from '../../../components/ButtonLink';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { Badge, Button, FormAlert, formError } from '../../../components/form';
import { formatDate, formatDateTime } from '../../../lib/format';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { trackStyle } from '../../learning/components/trackStyles';
import { useTracks } from '../../learning/api';
import { useSkills, type StudentSkill } from '../../profile/api';
import { useAssessments, useEvidence, useStartAttempt } from '../api';
import { formatPercent, minutesOf, testAction } from '../logic';
import { useAssessmentText } from '../text';
import { InvitationsSection } from './InvitationsSection';
import type { AssessmentSummary, EvidenceItem } from '../types';


/**
 * `/skills`: company test invitations, verified and declared levels, the platform tests that verify them, and the
 * evidence history.
 */
export function SkillsPage() {
  const text = useAssessmentText();
  const tests = useAssessments();
  const skills = useSkills();
  const evidence = useEvidence();
  const tracks = useTracks();

  const skillBySlug = new Map((skills.data ?? []).map((s) => [s.slug, s]));
  const trackBySkill = new Map((tracks.data?.items ?? []).map((t, index) => [t.skill.slug, { id: t.id, index }]));
  const verifiedCount = (skills.data ?? []).filter((s) => s.verifiedLevel > 0).length;
  const passedCount = (tests.data ?? []).filter((t) => t.standing.state === 'PASSED').length;

  return (
    <>
      <PageHero
        eyebrow={text.skills.eyebrow}
        title={text.skills.title}
        subtitle={text.skills.subtitle}
      >
        <dl className="mt-8 grid max-w-xl grid-cols-3 gap-3">
          <HeroStat label={text.skills.statVerified} value={verifiedCount} />
          <HeroStat label={text.skills.statPassed} value={passedCount} />
          <HeroStat label={text.skills.statAvailable} value={tests.data?.length ?? 0} />
        </dl>
      </PageHero>

      <InvitationsSection />

      <section aria-labelledby="tests-heading" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h2 id="tests-heading" className="text-xl font-bold text-slate-950 dark:text-white">
          {text.skills.testsHeading}
        </h2>
        <div className="mt-4">
          {tests.isPending ? (
            <LoadingState label={text.skills.loading} />
          ) : tests.isError ? (
            <ErrorState error={tests.error} onRetry={() => void tests.refetch()} />
          ) : tests.data.length === 0 ? (
            <EmptyState title={text.skills.emptyTitle}>{text.skills.emptyBody}</EmptyState>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {tests.data.map((test, index) => {
                const track = trackBySkill.get(test.skill.slug);
                return (
                  <li key={test.id}>
                    <TestCard
                      test={test}
                      skill={skillBySlug.get(test.skill.slug)}
                      styleIndex={track?.index ?? index}
                      trackId={track?.id ?? null}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="evidence-heading" className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <h2 id="evidence-heading" className="text-xl font-bold text-slate-950 dark:text-white">
          {text.skills.evidenceHeading}
        </h2>
        <div className="mt-4">
          {evidence.isPending ? null : evidence.isError ? (
            <ErrorState error={evidence.error} onRetry={() => void evidence.refetch()} />
          ) : evidence.data.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-5 py-6 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
              {text.skills.evidenceEmpty}
            </p>
          ) : (
            <ol className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {evidence.data.map((item) => (
                <EvidenceRow key={item.id} item={item} />
              ))}
            </ol>
          )}
        </div>
      </section>
    </>
  );
}

function HeroStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-emerald-900/10 bg-white/80 px-4 py-3 shadow-xs backdrop-blur dark:border-emerald-400/15 dark:bg-slate-900/70">
      <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 text-2xl font-extrabold text-slate-950 tabular-nums dark:text-white">{value}</dd>
    </div>
  );
}

function TestCard({
  test,
  skill,
  styleIndex,
  trackId,
}: {
  test: AssessmentSummary;
  skill: StudentSkill | undefined;
  styleIndex: number;
  trackId: string | null;
}) {
  const text = useAssessmentText();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const start = useStartAttempt();
  const [confirming, setConfirming] = useState(false);
  const action = testAction(test.standing);
  const style = trackStyle(styleIndex);
  const verified = skill?.verifiedLevel ?? 0;
  const declared = skill?.declaredLevel ?? 0;
  const headingId = `test-${test.id}`;

  const begin = () =>
    start.mutate(test.id, {
      onSuccess: (attempt) => void navigate(`/tests/attempts/${attempt.id}`),
    });

  const stateBadge =
    test.standing.state === 'PASSED' ? (
      <Badge tone="success">{text.skills.statePassed}</Badge>
    ) : test.standing.state === 'IN_PROGRESS' ? (
      <Badge tone="info">{text.skills.stateInProgress}</Badge>
    ) : test.standing.state === 'FAILED' ? (
      <Badge tone="warning">{text.skills.stateFailed}</Badge>
    ) : null;

  return (
    <article
      aria-labelledby={headingId}
      className="flex h-full flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`inline-flex size-11 shrink-0 items-center justify-center rounded-2xl text-base font-extrabold ${style.iconBg}`}
        >
          {verified > 0 ? `L${verified}` : '–'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>{formatTemplate(text.skills.level, { n: test.level })}</Badge>
            {stateBadge}
          </div>
          <h3 id={headingId} className="mt-1.5 font-bold text-slate-950 dark:text-white">
            {test.title}
          </h3>
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
        <li>
          {formatTemplate(text.skills.minutes, {
            n: minutesOf(test.durationSeconds),
          })}
        </li>
        <li>{formatTemplate(text.skills.questions, { n: test.questionCount })}</li>
        <li>{formatTemplate(text.skills.passMark, { n: test.passPercent })}</li>
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        {verified > 0 ? (
          <span className="font-semibold text-emerald-800 dark:text-emerald-300">
            {formatTemplate(text.skills.verified, { n: verified })}
          </span>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">{text.skills.notVerified}</span>
        )}
        {declared > 0 && (
          <span className="text-slate-500 dark:text-slate-400">
            · {formatTemplate(text.skills.declared, { n: declared })}
          </span>
        )}
        {test.standing.bestPercent !== null && (
          <span className="text-slate-500 dark:text-slate-400">
            ·{' '}
            {formatTemplate(text.skills.best, {
              score: formatPercent(test.standing.bestPercent),
            })}
          </span>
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
              <li>
                {formatTemplate(text.skills.beforeTimer, {
                  n: minutesOf(test.durationSeconds),
                })}
              </li>
              <li>{text.skills.beforeSave}</li>
              <li>{text.skills.beforeRetake}</li>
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
            {action.kind === 'start' && <Button onClick={() => setConfirming(true)}>{text.skills.start}</Button>}
            {action.kind === 'retake' && <Button onClick={() => setConfirming(true)}>{text.skills.retake}</Button>}
            {action.kind === 'resume' && (
              <ButtonLink to={`/tests/attempts/${action.attemptId}`} variant="primary">
                {text.skills.resume}
              </ButtonLink>
            )}
            {action.kind === 'cooldown' && (
              <span className="text-sm font-medium text-amber-800 dark:text-amber-300">
                {formatTemplate(text.skills.cooldown, {
                  date: formatDateTime(action.until),
                })}
              </span>
            )}
            {(action.kind === 'passed' || action.kind === 'cooldown' || action.kind === 'retake') &&
              action.attemptId && (
                <ButtonLink to={`/tests/attempts/${action.attemptId}/result`} variant="secondary">
                  {text.skills.viewResult}
                </ButtonLink>
              )}
            {action.kind !== 'passed' && trackId && (
              <Link
                to={`/learn/tracks/${trackId}`}
                className="text-sm font-semibold text-emerald-800 underline-offset-4 hover:underline dark:text-emerald-300"
              >
                {text.skills.reviewTrack}
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function EvidenceRow({ item }: { item: EvidenceItem }) {
  const text = useAssessmentText();
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div className="min-w-0">
        <p className="font-semibold text-slate-950 dark:text-white">
          {formatTemplate(text.skills.evidenceItem, {
            skill: item.skill.name,
            level: item.level,
            score: formatPercent(item.percent),
          })}
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {item.assessmentTitle} · {formatDate(item.createdAt)}
        </p>
      </div>
      <Link
        to={`/tests/attempts/${item.attemptId}/result`}
        className="text-sm font-semibold text-emerald-800 underline-offset-4 hover:underline dark:text-emerald-300"
      >
        {text.skills.viewResult}
      </Link>
    </li>
  );
}
