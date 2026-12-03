import { Link, useParams } from 'react-router-dom';
import { describeError } from '../../../api/errors';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { useLanguage } from '../../../lib/i18n';
import { useMe } from '../../auth/api';
import { useLesson, useLessonProgress } from '../api';
import { MarkdownContent } from '../components/MarkdownContent';
import { ArrowIcon, CheckCircleIcon } from '../components/icons';
import { stripLeadingTitle } from '../progress';
import type { LessonDetail } from '../types';

export function LessonPage() {
  const { lessonId = '' } = useParams();
  const lesson = useLesson(lessonId);
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      {lesson.isPending ? (
        <LoadingState label={t.learning.loadingLesson} />
      ) : lesson.isError ? (
        <>
          <Link to="/learn" className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300">
            ← {t.learning.allTracks}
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
  const { t } = useLanguage();

  return (
    <article>
      <nav aria-label={t.learning.breadcrumbLabel} className="text-sm text-slate-600 dark:text-slate-400">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to="/learn" className="hover:text-emerald-700 hover:underline dark:hover:text-emerald-300">
              {t.learning.eyebrow}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              to={`/learn/tracks/${lesson.track.id}`}
              className="hover:text-emerald-700 hover:underline dark:hover:text-emerald-300"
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
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{lesson.module.title}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {lesson.title}
        </h1>
        <p className="mt-3 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
          <span>
            {lesson.minutes} {t.learning.minRead}
          </span>
          {lesson.completed && (
            <span className="flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircleIcon className="size-4" />
              {t.learning.completedLabel}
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
            className="flex items-center gap-2 text-emerald-700 hover:underline dark:text-emerald-300"
          >
            <ArrowIcon direction="left" className="size-4" />
            {t.learning.previousLesson}
          </Link>
        ) : (
          <span />
        )}
        {lesson.nextLessonId ? (
          <Link
            to={`/learn/lessons/${lesson.nextLessonId}`}
            className="flex items-center gap-2 text-emerald-700 hover:underline dark:text-emerald-300"
          >
            {t.learning.nextLesson}
            <ArrowIcon direction="right" className="size-4" />
          </Link>
        ) : (
          <Link to={`/learn/tracks/${lesson.track.id}`} className="text-emerald-700 hover:underline dark:text-emerald-300">
            {t.learning.backToTrack}
          </Link>
        )}
      </nav>
    </article>
  );
}

/** Only students have lesson progress; other roles can read lessons but have nothing to save. */
function CompletionSection({ lesson }: { lesson: LessonDetail }) {
  const me = useMe();
  const { t } = useLanguage();
  if (me.data?.role === 'STUDENT') {
    return <CompletionPanel lesson={lesson} />;
  }
  return (
    <p className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      {t.learning.studentOnlyProgress}
    </p>
  );
}

function CompletionPanel({ lesson }: { lesson: LessonDetail }) {
  const progress = useLessonProgress(lesson.id);
  const { lang, t } = useLanguage();

  return (
    <section
      aria-label={t.learning.lessonCompletionLabel}
      className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-slate-950 dark:text-white">
            {lesson.completed ? t.learning.completedPrompt : t.learning.finishedPrompt}
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.learning.completionNote}</p>
        </div>
        <button
          type="button"
          aria-pressed={lesson.completed}
          disabled={progress.isPending}
          onClick={() => progress.mutate(!lesson.completed)}
          className={
            lesson.completed
              ? 'shrink-0 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
              : 'shrink-0 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400'
          }
        >
          {progress.isPending
            ? t.common.saving
            : lesson.completed
              ? t.learning.markIncomplete
              : t.learning.markComplete}
        </button>
      </div>
      {progress.isError && (
        <p role="alert" className="mt-4 text-sm font-medium text-red-700 dark:text-red-400">
          {t.learning.notSavedPrefix} {describeError(progress.error, lang)}
        </p>
      )}
    </section>
  );
}
