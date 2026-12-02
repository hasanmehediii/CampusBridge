import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState, ProgressBar } from '../../../components/feedback';
import { useTracks } from '../api';
import { CheckCircleIcon } from '../components/icons';
import { continueLabel, percentComplete } from '../progress';
import type { TrackSummary } from '../types';

export function LearnPage() {
  const tracks = useTracks();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">Learn</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Learning tracks</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          Work through short lessons at your own pace. Lesson progress is saved to your account. Verified skills come
          only from passing a track assessment.
        </p>
      </header>

      <section aria-label="Tracks" className="mt-10">
        {tracks.isPending ? (
          <LoadingState label="Loading tracks…" />
        ) : tracks.isError ? (
          <ErrorState error={tracks.error} onRetry={() => void tracks.refetch()} />
        ) : tracks.data.items.length === 0 ? (
          <EmptyState title="No tracks are published yet.">Check back soon.</EmptyState>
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
  const percent = percentComplete(track.completedLessonCount, track.lessonCount);
  const done = track.lessonCount > 0 && track.completedLessonCount >= track.lessonCount;

  return (
    <Link
      to={`/learn/tracks/${track.id}`}
      className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
          {track.skill.name}
        </span>
        {done && (
          <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircleIcon className="size-4" />
            Completed
          </span>
        )}
      </div>
      <h2 className="mt-4 text-lg font-semibold group-hover:text-indigo-700 dark:group-hover:text-indigo-300">
        {track.title}
      </h2>
      <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600 dark:text-slate-400">{track.summary}</p>
      <div className="mt-6">
        <div className="mb-2 flex justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>
            {track.completedLessonCount} of {track.lessonCount} lessons
          </span>
          <span>{percent}%</span>
        </div>
        <ProgressBar value={percent} label={`${track.title} progress`} />
      </div>
      <span className="mt-5 text-sm font-medium text-indigo-700 dark:text-indigo-300">{continueLabel(track)} →</span>
    </Link>
  );
}
