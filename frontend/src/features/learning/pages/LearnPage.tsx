import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState, ProgressBar } from '../../../components/feedback';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { useTracks } from '../api';
import { CheckCircleIcon } from '../components/icons';
import { trackStyle } from '../components/trackStyles';
import { percentComplete } from '../progress';
import { useLearnText } from '../text';
import type { TrackSummary } from '../types';

export function LearnPage() {
  const tracks = useTracks();
  const { t } = useLanguage();
  const text = useLearnText();
  const items = tracks.data?.items ?? [];
  const stats = tracks.data
    ? [
        { label: text.learn.statTracks, value: items.length },
        {
          label: text.learn.statLessonsDone,
          value: `${items.reduce((sum, track) => sum + Math.min(track.completedLessonCount, track.lessonCount), 0)} / ${items.reduce((sum, track) => sum + track.lessonCount, 0)}`,
        },
        {
          label: text.learn.statTracksDone,
          value: items.filter((track) => track.lessonCount > 0 && track.completedLessonCount >= track.lessonCount).length,
        },
      ]
    : [];

  return (
    <>
      <section className="relative overflow-hidden border-b border-emerald-950/10 bg-gradient-to-br from-[#ebf7f3] via-[#f6fbf9] to-[#e4f3ee] dark:border-emerald-500/15 dark:from-[#061316] dark:via-[#07191a] dark:to-[#0a211e]">
        <div
          aria-hidden="true"
          className="bg-cb-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_60%_40%,black_30%,transparent_85%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 size-[360px] rounded-full bg-emerald-300/20 blur-3xl dark:bg-emerald-600/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-24 size-[380px] rounded-full bg-teal-300/25 blur-3xl dark:bg-teal-500/15"
        />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-end">
          <header className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-800/15 bg-white/80 py-1 pr-3.5 pl-1.5 text-[11px] font-semibold tracking-wider text-emerald-900 uppercase shadow-xs backdrop-blur-xs dark:border-emerald-400/20 dark:bg-slate-900/75 dark:text-emerald-200">
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950">
                <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" aria-hidden="true" />
              </span>
              {t.learning.eyebrow}
            </div>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
              {t.learning.title}
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {t.learning.subtitle}
            </p>
          </header>
          {stats.length > 0 && (
            <dl className="grid grid-cols-3 gap-3 lg:col-span-5">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200/90 bg-white/85 p-4 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80"
                >
                  <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">{stat.label}</dt>
                  <dd className="mt-1 text-2xl font-bold text-slate-950 tabular-nums dark:text-white">{stat.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <section aria-label={t.learning.tracksLabel} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {tracks.isPending ? (
          <LoadingState label={t.learning.loadingTracks} />
        ) : tracks.isError ? (
          <ErrorState error={tracks.error} onRetry={() => void tracks.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState title={t.learning.noTracksTitle}>{t.learning.noTracksBody}</EmptyState>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((track, index) => (
              <li key={track.id}>
                <TrackCard track={track} index={index} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function TrackCard({ track, index }: { track: TrackSummary; index: number }) {
  const { t } = useLanguage();
  const style = trackStyle(index);
  const percent = percentComplete(track.completedLessonCount, track.lessonCount);
  const done = track.lessonCount > 0 && track.completedLessonCount >= track.lessonCount;
  const cta = done
    ? t.learning.reviewTrack
    : track.completedLessonCount > 0
      ? t.learning.continueTrack
      : t.learning.startTrack;

  return (
    <Link
      to={`/learn/tracks/${track.id}`}
      className={`group flex h-full flex-col rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:border-slate-800 dark:bg-slate-900/95 ${style.hoverBorder}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex size-10 items-center justify-center rounded-xl text-sm font-bold ${style.iconBg}`}>
          {String(index + 1).padStart(2, '0')}
        </span>
        {done ? (
          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircleIcon className="size-4" />
            {t.learning.completedLabel}
          </span>
        ) : (
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style.badge}`}>
            {track.skill.name}
          </span>
        )}
      </div>
      <h2 className="mt-4 text-lg font-semibold text-slate-950 transition group-hover:text-emerald-800 dark:text-white dark:group-hover:text-emerald-300">
        {track.title}
      </h2>
      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{track.summary}</p>
      <div className="mt-6">
        <div className="mb-2 flex justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>
            {formatTemplate(t.learning.lessonsCount, {
              done: track.completedLessonCount,
              total: track.lessonCount,
            })}
          </span>
          <span className="font-semibold tabular-nums">{percent}%</span>
        </div>
        <ProgressBar value={percent} label={`${track.title} progress`} />
      </div>
      <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
        {cta}
        <span aria-hidden="true" className="transition group-hover:translate-x-0.5">
          →
        </span>
      </span>
    </Link>
  );
}
