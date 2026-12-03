import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { useMe } from '../../auth/api';
import { useTrack } from '../api';
import { CheckCircleIcon, CircleIcon } from '../components/icons';
import { hasLab } from '../labs/registry';
import { lessonToContinue, percentComplete } from '../progress';
import { useLearnText } from '../text';
import type { TrackDetail } from '../types';

export function TrackPage() {
  const { trackId = '' } = useParams();
  const track = useTrack(trackId);
  const { t } = useLanguage();

  if (track.isPending || track.isError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <Link to="/learn" className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300">
          ← {t.learning.allTracks}
        </Link>
        <div className="mt-6">
          {track.isPending ? (
            <LoadingState label={t.learning.loadingTrack} />
          ) : (
            <ErrorState error={track.error} onRetry={() => void track.refetch()} />
          )}
        </div>
      </div>
    );
  }
  return <TrackContent track={track.data} />;
}

function TrackContent({ track }: { track: TrackDetail }) {
  const { t } = useLanguage();
  const text = useLearnText();
  const me = useMe();
  const percent = percentComplete(track.completedLessonCount, track.lessonCount);
  const next = lessonToContinue(track.modules);
  const modules = [...track.modules].sort((a, b) => a.position - b.position);
  const done = track.lessonCount > 0 && track.completedLessonCount >= track.lessonCount;
  const cta = done
    ? t.learning.reviewTrack
    : track.completedLessonCount > 0
      ? t.learning.continueTrack
      : t.learning.startTrack;

  return (
    <>
      <section className="relative overflow-hidden border-b border-emerald-950/10 bg-gradient-to-br from-[#ebf7f3] via-[#f6fbf9] to-[#e4f3ee] dark:border-emerald-500/15 dark:from-[#061316] dark:via-[#07191a] dark:to-[#0a211e]">
        <div
          aria-hidden="true"
          className="bg-cb-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_30%_30%,black_30%,transparent_85%)]"
        />
        <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
          <Link
            to="/learn"
            className="text-sm font-medium text-emerald-700 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-emerald-300"
          >
            ← {t.learning.allTracks}
          </Link>
          <div className="mt-6 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <header className="max-w-2xl">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 ring-inset dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800/70">
                {track.skill.name}
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                {track.title}
              </h1>
              <p className="mt-3 text-slate-600 dark:text-slate-300">{track.summary}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {next && (
                  <Link
                    to={`/learn/lessons/${next.id}`}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0c3b2e] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20 transition hover:-translate-y-0.5 hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300"
                  >
                    {cta} →
                  </Link>
                )}
                {me.data?.role === 'STUDENT' && (
                  <Link
                    to={`/practice?skill=${encodeURIComponent(track.skill.slug)}`}
                    className="inline-flex items-center rounded-full border border-emerald-300 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 shadow-xs transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                  >
                    {formatTemplate(t.learning.practiceSkillLink, { skill: track.skill.name })}
                  </Link>
                )}
              </div>
            </header>
            <section
              aria-label={t.learning.yourProgress}
              className="flex shrink-0 items-center gap-4 rounded-3xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80"
            >
              <ProgressRing percent={percent} label={`${track.title} progress`} />
              <div>
                <p className="text-sm font-semibold text-slate-950 dark:text-white">{t.learning.yourProgress}</p>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                  {formatTemplate(t.learning.lessonsComplete, {
                    done: track.completedLessonCount,
                    total: track.lessonCount,
                  })}
                </p>
              </div>
            </section>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
        {modules.length === 0 ? (
          <EmptyState title={t.learning.noLessonsTitle} />
        ) : (
          <ol className="relative space-y-8 border-l-2 border-emerald-200 pl-6 sm:pl-8 dark:border-emerald-900/70">
            {modules.map((module, index) => {
              const moduleDone = module.lessons.length > 0 && module.lessons.every((l) => l.completed);
              return (
                <li key={module.id} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 -left-[calc(1.5rem+13px)] inline-flex size-6 items-center justify-center rounded-full text-xs font-bold ring-4 ring-[#f5faf8] sm:-left-[calc(2rem+13px)] dark:ring-[#060f12] ${
                      moduleDone
                        ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                        : 'bg-white text-emerald-800 ring-offset-0 dark:bg-slate-900 dark:text-emerald-300'
                    } border border-emerald-300 dark:border-emerald-800`}
                  >
                    {index + 1}
                  </span>
                  <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    {t.learning.modulePrefix} {index + 1} ·{' '}
                    <span className="text-slate-900 normal-case dark:text-slate-100">{module.title}</span>
                  </h2>
                  <ol className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                    {[...module.lessons]
                      .sort((a, b) => a.position - b.position)
                      .map((lesson) => (
                        <li key={lesson.id}>
                          <Link
                            to={`/learn/lessons/${lesson.id}`}
                            className="group flex items-center gap-4 px-5 py-4 transition hover:bg-emerald-50/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-700 dark:hover:bg-emerald-950/20"
                          >
                            {lesson.completed ? (
                              <CheckCircleIcon className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <CircleIcon className="size-5 shrink-0 text-slate-400 dark:text-slate-600" />
                            )}
                            <span className="flex-1 font-medium text-slate-900 group-hover:text-emerald-800 dark:text-slate-100 dark:group-hover:text-emerald-300">
                              {lesson.title}
                              {lesson.completed && <span className="sr-only"> {t.learning.completedSr}</span>}
                            </span>
                            {hasLab(lesson.slug) && (
                              <span className="hidden rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-200 ring-inset sm:inline-flex dark:bg-teal-950/70 dark:text-teal-300 dark:ring-teal-800/70">
                                {text.learn.labBadge}
                              </span>
                            )}
                            <span className="text-sm text-slate-500 tabular-nums dark:text-slate-400">
                              {lesson.minutes} {t.learning.minShort}
                            </span>
                          </Link>
                        </li>
                      ))}
                  </ol>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </>
  );
}

function ProgressRing({ percent, label }: { percent: number; label: string }) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="relative size-20 shrink-0"
    >
      <svg viewBox="0 0 72 72" className="size-20 -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="track-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#047857" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
        <circle cx="36" cy="36" r={radius} fill="none" strokeWidth="7" className="stroke-slate-200 dark:stroke-slate-800" />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          stroke="url(#track-ring)"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-slate-950 tabular-nums dark:text-white">
        {percent}%
      </span>
    </div>
  );
}
