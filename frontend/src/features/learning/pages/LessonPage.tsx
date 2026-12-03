import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { describeError } from '../../../api/errors';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { useMe } from '../../auth/api';
import { useLesson, useLessonProgress, useTrack } from '../api';
import { MarkdownContent } from '../components/MarkdownContent';
import { QuickCheck } from '../components/QuickCheck';
import { ArrowIcon, CheckCircleIcon, CircleIcon } from '../components/icons';
import { LessonLab } from '../labs/LessonLab';
import { hasLab } from '../labs/registry';
import { orderedLessons, stripLeadingTitle } from '../progress';
import { useLearnText } from '../text';
import type { LessonDetail, TrackDetail } from '../types';

export function LessonPage() {
  const { lessonId = '' } = useParams();
  const lesson = useLesson(lessonId);
  const { t } = useLanguage();

  if (lesson.isPending || lesson.isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {lesson.isPending ? (
          <LoadingState label={t.learning.loadingLesson} />
        ) : (
          <>
            <Link to="/learn" className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300">
              ← {t.learning.allTracks}
            </Link>
            <div className="mt-6">
              <ErrorState error={lesson.error} onRetry={() => void lesson.refetch()} />
            </div>
          </>
        )}
      </div>
    );
  }
  return <LessonContent key={lesson.data.id} lesson={lesson.data} />;
}

function LessonContent({ lesson }: { lesson: LessonDetail }) {
  const { t } = useLanguage();
  const text = useLearnText();
  const me = useMe();
  const track = useTrack(lesson.track.id);
  const lessons = track.data ? orderedLessons(track.data.modules) : [];
  const index = lessons.findIndex((l) => l.id === lesson.id);
  const isStudent = me.data?.role === 'STUDENT';
  const lab = hasLab(lesson.slug);

  return (
    <>
      <ReadingProgress label={text.learn.readingProgress} />
      <header className="relative overflow-hidden border-b border-emerald-950/10 bg-gradient-to-br from-[#ebf7f3] via-[#f6fbf9] to-[#e4f3ee] dark:border-emerald-500/15 dark:from-[#061316] dark:via-[#07191a] dark:to-[#0a211e]">
        <div
          aria-hidden="true"
          className="bg-cb-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_85%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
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
          <p className="mt-6 text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
            {lesson.module.title}
          </p>
          <h1 className="mt-2 max-w-3xl text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            {lesson.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <Chip>
              {lesson.minutes} {t.learning.minRead}
            </Chip>
            {index >= 0 && <Chip>{formatTemplate(text.learn.lessonOf, { n: index + 1, total: lessons.length })}</Chip>}
            {lab && (
              <a
                href="#lab"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-200 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-900"
              >
                <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                {text.learn.labBadge} ↓
              </a>
            )}
            {lesson.completed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 dark:bg-slate-900/70 dark:text-emerald-300 dark:ring-emerald-800">
                <CheckCircleIcon className="size-4" />
                {t.learning.completedLabel}
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <article className="min-w-0">
          <MarkdownContent markdown={stripLeadingTitle(lesson.bodyMarkdown, lesson.title)} />

          <LessonLab slug={lesson.slug} />

          {isStudent && track.data && <QuickCheck skill={track.data.skill} lessonIndex={Math.max(0, index)} />}

          {isStudent ? (
            <CompletionPanel lesson={lesson} />
          ) : (
            <p className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {t.learning.studentOnlyProgress}
            </p>
          )}

          <nav aria-label="Lesson navigation" className="mt-8 grid gap-3 sm:grid-cols-2">
            {lesson.previousLessonId ? (
              <NavCard
                to={`/learn/lessons/${lesson.previousLessonId}`}
                label={t.learning.previousLesson}
                title={index > 0 ? lessons[index - 1]?.title : undefined}
                direction="left"
              />
            ) : (
              <span className="hidden sm:block" />
            )}
            {lesson.nextLessonId ? (
              <NavCard
                to={`/learn/lessons/${lesson.nextLessonId}`}
                label={t.learning.nextLesson}
                title={index >= 0 ? lessons[index + 1]?.title : undefined}
                direction="right"
              />
            ) : (
              <NavCard to={`/learn/tracks/${lesson.track.id}`} label={t.learning.backToTrack} direction="right" />
            )}
          </nav>
        </article>

        {track.data && <TrackOutline track={track.data} currentId={lesson.id} />}
      </div>
    </>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900/70 dark:text-slate-300 dark:ring-slate-700">
      {children}
    </span>
  );
}

function NavCard({
  to,
  label,
  title,
  direction,
}: {
  to: string;
  label: string;
  title?: string;
  direction: 'left' | 'right';
}) {
  return (
    <Link
      to={to}
      className={`group flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 ${
        direction === 'right' ? 'flex-row-reverse text-right sm:col-start-2' : ''
      }`}
    >
      <ArrowIcon direction={direction} className="size-5 shrink-0 text-emerald-700 dark:text-emerald-300" />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-emerald-800 dark:text-emerald-300">{label}</span>
        {title && <span className="block truncate text-sm text-slate-600 dark:text-slate-400">{title}</span>}
      </span>
    </Link>
  );
}

/** Track outline beside the lesson on wide screens. */
function TrackOutline({ track, currentId }: { track: TrackDetail; currentId: string }) {
  const text = useLearnText();
  const modules = [...track.modules].sort((a, b) => a.position - b.position);
  return (
    <aside aria-label={text.learn.inThisTrack} className="hidden lg:block">
      <div className="sticky top-24 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
          {text.learn.inThisTrack}
        </p>
        <Link
          to={`/learn/tracks/${track.id}`}
          className="mt-1 block font-semibold text-slate-950 hover:text-emerald-800 dark:text-white dark:hover:text-emerald-300"
        >
          {track.title}
        </Link>
        <ol className="mt-3 max-h-[60vh] space-y-3 overflow-y-auto pr-1">
          {modules.map((module) => (
            <li key={module.id}>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{module.title}</p>
              <ol className="mt-1 space-y-0.5">
                {[...module.lessons]
                  .sort((a, b) => a.position - b.position)
                  .map((l) => {
                    const current = l.id === currentId;
                    return (
                      <li key={l.id}>
                        <Link
                          to={`/learn/lessons/${l.id}`}
                          aria-current={current ? 'page' : undefined}
                          className={`flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                            current
                              ? 'bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                              : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          {l.completed ? (
                            <CheckCircleIcon className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <CircleIcon className="mt-0.5 size-4 shrink-0 text-slate-400 dark:text-slate-600" />
                          )}
                          <span>{l.title}</span>
                        </Link>
                      </li>
                    );
                  })}
              </ol>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}

/** Thin bar at the top of the window showing how far the reader has scrolled. */
function ReadingProgress({ label }: { label: string }) {
  const [percent, setPercent] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setPercent(max > 0 ? Math.min(100, Math.round((window.scrollY / max) * 100)) : 0);
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-1 bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-400 transition-[width] duration-150"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function CompletionPanel({ lesson }: { lesson: LessonDetail }) {
  const progress = useLessonProgress(lesson.id);
  const { lang, t } = useLanguage();

  return (
    <section
      aria-label={t.learning.lessonCompletionLabel}
      className={`mt-12 overflow-hidden rounded-3xl border p-6 shadow-xs transition ${
        lesson.completed
          ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:border-emerald-800 dark:from-emerald-950/50 dark:via-slate-900 dark:to-teal-950/40'
          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`inline-flex size-10 shrink-0 items-center justify-center rounded-2xl ${
              lesson.completed
                ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800'
            }`}
          >
            {lesson.completed ? <CheckCircleIcon className="size-6" /> : <CircleIcon className="size-6" />}
          </span>
          <div>
            <p className="font-semibold text-slate-950 dark:text-white">
              {lesson.completed ? t.learning.completedPrompt : t.learning.finishedPrompt}
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.learning.completionNote}</p>
          </div>
        </div>
        <button
          type="button"
          aria-pressed={lesson.completed}
          disabled={progress.isPending}
          onClick={() => progress.mutate(!lesson.completed)}
          className={
            lesson.completed
              ? 'shrink-0 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              : 'shrink-0 rounded-full bg-[#0c3b2e] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20 transition hover:-translate-y-0.5 hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300'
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
