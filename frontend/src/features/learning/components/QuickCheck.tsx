import { useState } from 'react';
import { Link } from 'react-router-dom';
import { describeError } from '../../../api/errors';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { usePracticeAnswer, usePracticeQuestion, usePracticeQuestions } from '../../practice/api';
import type { PracticeQuestionSummary } from '../../practice/types';
import type { SkillRef } from '../types';
import { useLearnText } from '../text';
import { MarkdownContent } from './MarkdownContent';

const QUICK_COUNT = 3;

/** Picks up to three multiple-choice questions, rotating by lesson so neighbouring lessons show different ones. */
export function pickQuickQuestions(items: PracticeQuestionSummary[], lessonIndex: number): PracticeQuestionSummary[] {
  const mcq = items.filter((q) => q.kind === 'MCQ');
  if (mcq.length <= QUICK_COUNT) {
    return mcq;
  }
  const start = (Math.max(0, lessonIndex) * QUICK_COUNT) % mcq.length;
  return Array.from({ length: QUICK_COUNT }, (_, i) => mcq[(start + i) % mcq.length]);
}

/** In-lesson practice for students. Uses the stateless practice API: nothing is stored and no evidence is created. */
export function QuickCheck({ skill, lessonIndex }: { skill: SkillRef; lessonIndex: number }) {
  const text = useLearnText();
  const questions = usePracticeQuestions(skill.slug, 0);
  const picked = questions.data ? pickQuickQuestions(questions.data.items, lessonIndex) : [];

  if (questions.isError || (questions.data && picked.length === 0)) {
    // The lesson is still usable without the quick check; the practice page shows the full error or empty state.
    return null;
  }

  return (
    <section
      aria-labelledby="quick-check-title"
      className="mt-12 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="quick-check-title" className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">
            {text.quiz.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{text.quiz.intro}</p>
        </div>
        <Link
          to={`/practice?skill=${encodeURIComponent(skill.slug)}`}
          className="inline-flex shrink-0 items-center rounded-full border border-emerald-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
        >
          {formatTemplate(text.quiz.more, { skill: skill.name })} →
        </Link>
      </div>
      {questions.isPending ? (
        <p role="status" className="mt-5 text-sm text-slate-600 dark:text-slate-400">
          {text.quiz.loading}
        </p>
      ) : (
        <ol className="mt-5 space-y-4">
          {picked.map((question, index) => (
            <li key={question.id}>
              <QuickQuestion questionId={question.id} number={index + 1} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function QuickQuestion({ questionId, number }: { questionId: string; number: number }) {
  const text = useLearnText();
  const { lang } = useLanguage();
  const question = usePracticeQuestion(questionId);
  const answer = usePracticeAnswer(questionId);
  const [selected, setSelected] = useState<string | null>(null);
  const result = answer.data;

  if (question.isPending) {
    return <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800/60" />;
  }
  if (question.isError) {
    return (
      <p role="alert" className="text-sm text-red-700 dark:text-red-300">
        {describeError(question.error, lang)}
      </p>
    );
  }

  const name = `quick-${questionId}`;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (selected) answer.mutate(selected);
      }}
      className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40"
    >
      <div className="flex gap-2 text-sm font-medium">
        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          {number}
        </span>
        <div id={`${name}-prompt`} className="min-w-0 flex-1 [&_.markdown-body]:text-sm [&_p]:my-0">
          <MarkdownContent markdown={question.data.promptMarkdown} />
        </div>
      </div>
      <fieldset aria-labelledby={`${name}-prompt`} disabled={Boolean(result) || answer.isPending}>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {question.data.options.map((option) => {
            const isCorrect = result?.correctOptionKey === option.key;
            const isWrongPick = result && !result.correct && selected === option.key;
            return (
              <label
                key={option.key}
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 text-sm transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-emerald-700 ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                    : isWrongPick
                      ? 'border-red-500 bg-red-50 dark:bg-red-950/40'
                      : selected === option.key
                        ? 'border-emerald-600 bg-white ring-1 ring-emerald-600 dark:bg-slate-900'
                        : 'border-slate-200 bg-white hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-emerald-700'
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  value={option.key}
                  checked={selected === option.key}
                  onChange={() => setSelected(option.key)}
                  className="mt-0.5 accent-emerald-700"
                />
                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {!result && (
          <button
            type="submit"
            disabled={!selected || answer.isPending}
            className="rounded-full bg-emerald-800 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            {text.quiz.check}
          </button>
        )}
        {answer.isError && (
          <span role="alert" className="text-sm text-red-700 dark:text-red-300">
            {describeError(answer.error, lang)}
          </span>
        )}
      </div>
      {result && (
        <div
          aria-live="polite"
          className={`mt-3 rounded-xl border p-3 text-sm ${
            result.correct
              ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30'
              : 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30'
          }`}
        >
          <p className="font-semibold">{result.correct ? text.quiz.correct : text.quiz.incorrect}</p>
          <div className="mt-1 [&_.markdown-body]:text-sm">
            <MarkdownContent markdown={result.explanationMarkdown} />
          </div>
          {!result.correct && (
            <button
              type="button"
              onClick={() => {
                answer.reset();
                setSelected(null);
              }}
              className="mt-2 text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
            >
              {text.practice.tryAgain}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
