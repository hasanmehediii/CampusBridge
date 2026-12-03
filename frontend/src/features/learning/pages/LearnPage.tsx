import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState, ProgressBar } from '../../../components/feedback';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { useTracks } from '../api';
import { CheckCircleIcon } from '../components/icons';
import { percentComplete } from '../progress';
import type { TrackSummary } from '../types';

export function LearnPage() {
  const tracks = useTracks();
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold tracking-wider text-indigo-700 uppercase dark:text-indigo-300">
          {t.learning.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {t.learning.title}
        </h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">{t.learning.subtitle}</p>
      </header>

      <section aria-label={t.learning.tracksLabel} className="mt-10">
        {tracks.isPending ? (
          <LoadingState label={t.learning.loadingTracks} />
        ) : tracks.isError ? (
          <ErrorState error={tracks.error} onRetry={() => void tracks.refetch()} />
        ) : tracks.data.items.length === 0 ? (
          <EmptyState title={t.learning.noTracksTitle}>{t.learning.noTracksBody}</EmptyState>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tracks.data.items.map((track) => (
              <li key={track.id}>
                <TrackCard track={track} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function TrackCard({ track }: { track: TrackSummary }) {
  const { t } = useLanguage();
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
      className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
          {track.skill.name}
        </span>
        {done && (
          <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircleIcon className="size-4" />
            {t.learning.completedLabel}
          </span>
        )}
      </div>
      <h2 className="mt-4 text-lg font-semibold text-slate-950 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">
        {track.title}
      </h2>
      <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600 dark:text-slate-400">{track.summary}</p>
      <div className="mt-6">
        <div className="mb-2 flex justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>
            {formatTemplate(t.learning.lessonsCount, {
              done: track.completedLessonCount,
              total: track.lessonCount,
            })}
          </span>
          <span>{percent}%</span>
        </div>
        <ProgressBar value={percent} label={`${track.title} progress`} />
      </div>
      <span className="mt-5 text-sm font-medium text-indigo-700 dark:text-indigo-300">{cta} →</span>
    </Link>
  );
}
