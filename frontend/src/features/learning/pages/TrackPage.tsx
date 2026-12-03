import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState, ProgressBar } from '../../../components/feedback';
import { useMe } from '../../auth/api';
import { useTrack } from '../api';
import { CheckCircleIcon, CircleIcon } from '../components/icons';
import { continueLabel, lessonToContinue, percentComplete } from '../progress';
import type { TrackDetail } from '../types';

export function TrackPage() {
  const { trackId = '' } = useParams();
  const track = useTrack(trackId);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        to="/learn"
        className="text-sm font-medium text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-indigo-300"
      >
        ← All tracks
      </Link>
      <div className="mt-6">
        {track.isPending ? (
          <LoadingState label="Loading track…" />
        ) : track.isError ? (
          <ErrorState error={track.error} onRetry={() => void track.refetch()} />
        ) : (
          <TrackContent track={track.data} />
        )}
      </div>
    </div>
  );
}

function TrackContent({ track }: { track: TrackDetail }) {
  const me = useMe();
  const percent = percentComplete(track.completedLessonCount, track.lessonCount);
  const next = lessonToContinue(track.modules);
  const modules = [...track.modules].sort((a, b) => a.position - b.position);

  return (
    <>
      <header>
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
          {track.skill.name}
        </span>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{track.title}</h1>
        <p className="mt-3 max-w-2xl text-slate-600 dark:text-slate-400">{track.summary}</p>
        {me.data?.role === 'STUDENT' && (
          <Link
            to={`/practice?skill=${encodeURIComponent(track.skill.slug)}`}
            className="mt-4 inline-block text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300"
          >
            Practice {track.skill.name} questions →
          </Link>
        )}
      </header>

      <section
        aria-label="Your progress"
        className="mt-8 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex-1">
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-medium">
              {track.completedLessonCount} of {track.lessonCount} lessons complete
            </span>
            <span className="text-slate-600 dark:text-slate-400">{percent}%</span>
          </div>
          <ProgressBar value={percent} label={`${track.title} progress`} />
        </div>
        {next && (
          <Link
            to={`/learn/lessons/${next.id}`}
            className="inline-flex justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {continueLabel(track)}
          </Link>
        )}
      </section>

      {modules.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="This track has no lessons yet." />
        </div>
      ) : (
        <ol className="mt-10 space-y-8">
          {modules.map((module, index) => (
            <li key={module.id}>
              <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Module {index + 1} · <span className="text-slate-900 normal-case dark:text-slate-100">{module.title}</span>
              </h2>
              <ol className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {[...module.lessons]
                  .sort((a, b) => a.position - b.position)
                  .map((lesson) => (
                    <li key={lesson.id}>
                      <Link
                        to={`/learn/lessons/${lesson.id}`}
                        className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 dark:hover:bg-slate-800/60"
                      >
                        {lesson.completed ? (
                          <CheckCircleIcon className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <CircleIcon className="size-5 shrink-0 text-slate-400 dark:text-slate-600" />
                        )}
                        <span className="flex-1 font-medium">
                          {lesson.title}
                          {lesson.completed && <span className="sr-only"> (completed)</span>}
                        </span>
                        <span className="text-sm text-slate-500 dark:text-slate-400">{lesson.minutes} min</span>
                      </Link>
                    </li>
                  ))}
              </ol>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
