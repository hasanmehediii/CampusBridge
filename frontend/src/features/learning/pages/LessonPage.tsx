import { Link, useParams } from 'react-router-dom';
import { describeError } from '../../../api/errors';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { useMe } from '../../auth/api';
import { useLesson, useLessonProgress } from '../api';
import { MarkdownContent } from '../components/MarkdownContent';
import { ArrowIcon, CheckCircleIcon } from '../components/icons';
import { stripLeadingTitle } from '../progress';
import type { LessonDetail } from '../types';

export function LessonPage() {
  const { lessonId = '' } = useParams();
  const lesson = useLesson(lessonId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      {lesson.isPending ? (
        <LoadingState label="Loading lesson…" />
      ) : lesson.isError ? (
        <>
          <Link to="/learn" className="text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300">
            ← All tracks
          </Link>
          <div className="mt-6">
            <ErrorState error={lesson.error} onRetry={() => void lesson.refetch()} />
          </div>
        </>
      ) : (
        <LessonContent key={lesson.data.id} lesson={lesson.data} />
      )}
    </div>
  );
}

function LessonContent({ lesson }: { lesson: LessonDetail }) {
  return (
    <article>
      <nav aria-label="Breadcrumb" className="text-sm text-slate-600 dark:text-slate-400">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to="/learn" className="hover:text-indigo-700 hover:underline dark:hover:text-indigo-300">
              Learn
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              to={`/learn/tracks/${lesson.track.id}`}
              className="hover:text-indigo-700 hover:underline dark:hover:text-indigo-300"
            >
              {lesson.track.title}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-slate-900 dark:text-slate-100">
            {lesson.title}
          </li>
        </ol>
      </nav>

      <header className="mt-8 border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">{lesson.module.title}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{lesson.title}</h1>
        <p className="mt-3 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
          <span>{lesson.minutes} min read</span>
          {lesson.completed && (
            <span className="flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircleIcon className="size-4" />
              Completed
            </span>
          )}
        </p>
      </header>

      <div className="mt-8">
        <MarkdownContent markdown={stripLeadingTitle(lesson.bodyMarkdown, lesson.title)} />
      </div>

      <CompletionSection lesson={lesson} />

      <nav aria-label="Lesson navigation" className="mt-8 flex justify-between gap-4 text-sm font-medium">
        {lesson.previousLessonId ? (
          <Link
            to={`/learn/lessons/${lesson.previousLessonId}`}
            className="flex items-center gap-2 text-indigo-700 hover:underline dark:text-indigo-300"
          >
            <ArrowIcon direction="left" className="size-4" />
            Previous lesson
          </Link>
        ) : (
          <span />
        )}
        {lesson.nextLessonId ? (
          <Link
            to={`/learn/lessons/${lesson.nextLessonId}`}
            className="flex items-center gap-2 text-indigo-700 hover:underline dark:text-indigo-300"
          >
            Next lesson
            <ArrowIcon direction="right" className="size-4" />
          </Link>
        ) : (
          <Link to={`/learn/tracks/${lesson.track.id}`} className="text-indigo-700 hover:underline dark:text-indigo-300">
            Back to track
          </Link>
        )}
      </nav>
    </article>
  );
}

/** Only students have lesson progress; other roles can read lessons but have nothing to save. */
function CompletionSection({ lesson }: { lesson: LessonDetail }) {
  const me = useMe();
  if (me.data?.role === 'STUDENT') {
    return <CompletionPanel lesson={lesson} />;
  }
  return (
    <p className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      Lesson progress is saved for student accounts only.
    </p>
  );
}

function CompletionPanel({ lesson }: { lesson: LessonDetail }) {
  const progress = useLessonProgress(lesson.id);

  return (
    <section
      aria-label="Lesson completion"
      className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">{lesson.completed ? 'You completed this lesson.' : 'Finished reading?'}</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Completing a lesson saves your progress. It does not verify a skill; pass the track assessment for that.
          </p>
        </div>
        <button
          type="button"
          aria-pressed={lesson.completed}
          disabled={progress.isPending}
          onClick={() => progress.mutate(!lesson.completed)}
          className={
            lesson.completed
              ? 'shrink-0 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-60 dark:border-slate-700 dark:hover:bg-slate-800'
              : 'shrink-0 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400'
          }
        >
          {progress.isPending ? 'Saving…' : lesson.completed ? 'Mark as not complete' : 'Mark as complete'}
        </button>
      </div>
      {progress.isError && (
        <p role="alert" className="mt-4 text-sm font-medium text-red-700 dark:text-red-400">
          Your progress was not saved. {describeError(progress.error)}
        </p>
      )}
    </section>
  );
}
