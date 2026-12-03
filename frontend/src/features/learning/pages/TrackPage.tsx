import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState, ProgressBar } from '../../../components/feedback';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { useMe } from '../../auth/api';
import { useTrack } from '../api';
import { CheckCircleIcon, CircleIcon } from '../components/icons';
import { lessonToContinue, percentComplete } from '../progress';
import type { TrackDetail } from '../types';

export function TrackPage() {
  const { trackId = '' } = useParams();
  const track = useTrack(trackId);
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        to="/learn"
        className="text-sm font-medium text-emerald-700 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-emerald-300"
      >
        ← {t.learning.allTracks}
      </Link>
      <div className="mt-6">
        {track.isPending ? (
          <LoadingState label={t.learning.loadingTrack} />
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
  const { t } = useLanguage();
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
      <header>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          {track.skill.name}
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {track.title}
        </h1>
        <p className="mt-3 max-w-2xl text-slate-600 dark:text-slate-400">{track.summary}</p>
        {me.data?.role === 'STUDENT' && (
          <Link
            to={`/practice?skill=${encodeURIComponent(track.skill.slug)}`}
            className="mt-4 inline-block text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300"
          >
            {formatTemplate(t.learning.practiceSkillLink, { skill: track.skill.name })}
          </Link>
        )}
      </header>

      <section
        aria-label={t.learning.yourProgress}
        className="mt-8 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex-1">
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {formatTemplate(t.learning.lessonsComplete, {
                done: track.completedLessonCount,
                total: track.lessonCount,
              })}
            </span>
            <span className="text-slate-600 dark:text-slate-400">{percent}%</span>
          </div>
          <ProgressBar value={percent} label={`${track.title} progress`} />
        </div>
        {next && (
          <Link
            to={`/learn/lessons/${next.id}`}
            className="inline-flex justify-center rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            {cta}
          </Link>
        )}
      </section>

      {modules.length === 0 ? (
        <div className="mt-10">
          <EmptyState title={t.learning.noLessonsTitle} />
        </div>
      ) : (
        <ol className="mt-10 space-y-8">
          {modules.map((module, index) => (
            <li key={module.id}>
              <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                {t.learning.modulePrefix} {index + 1} ·{' '}
                <span className="text-slate-900 normal-case dark:text-slate-100">{module.title}</span>
              </h2>
              <ol className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {[...module.lessons]
                  .sort((a, b) => a.position - b.position)
                  .map((lesson) => (
                    <li key={lesson.id}>
                      <Link
                        to={`/learn/lessons/${lesson.id}`}
                        className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-700 dark:hover:bg-slate-800/60"
                      >
                        {lesson.completed ? (
                          <CheckCircleIcon className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <CircleIcon className="size-5 shrink-0 text-slate-400 dark:text-slate-600" />
                        )}
                        <span className="flex-1 font-medium text-slate-900 dark:text-slate-100">
                          {lesson.title}
                          {lesson.completed && <span className="sr-only"> {t.learning.completedSr}</span>}
                        </span>
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                          {lesson.minutes} {t.learning.minShort}
                        </span>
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
