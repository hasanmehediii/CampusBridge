import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { describeError } from '../../../api/errors';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { Badge, Button } from '../../../components/form';
import { MarkdownContent } from '../../learning/components/MarkdownContent';
import { usePracticeAnswer, usePracticeQuestion } from '../api';
import { difficultyLabel, difficultyTone, kindLabel } from '../labels';
import type { PracticeQuestionDetail } from '../types';

export function PracticeQuestionPage() {
  const { questionId = '' } = useParams();
  const question = usePracticeQuestion(questionId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Link to="/practice" className="text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300">
        ← All practice questions
      </Link>
      <div className="mt-6">
        {question.isPending ? (
          <LoadingState label="Loading question…" />
        ) : question.isError ? (
          <ErrorState error={question.error} onRetry={() => void question.refetch()} />
        ) : (
          <QuestionContent key={question.data.id} question={question.data} />
        )}
      </div>
    </div>
  );
}

function QuestionContent({ question }: { question: PracticeQuestionDetail }) {
  return (
    <article>
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{question.skill.name}</Badge>
          <Badge tone={difficultyTone[question.difficulty]}>{difficultyLabel(question.difficulty)}</Badge>
          {question.label && <Badge tone="warning">{question.label}</Badge>}
        </div>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{kindLabel(question.kind)} question</h1>
      </header>

      <div className="mt-6">
        <MarkdownContent markdown={question.promptMarkdown} />
      </div>

      {question.kind === 'MCQ' ? <McqAnswer question={question} /> : <CodingSamples question={question} />}
    </article>
  );
}

function McqAnswer({ question }: { question: PracticeQuestionDetail }) {
  const [selected, setSelected] = useState<string | null>(null);
  const answer = usePracticeAnswer(question.id);
  const result = answer.data;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (selected) {
      answer.mutate(selected);
    }
  };
  const tryAgain = () => {
    answer.reset();
    setSelected(null);
  };

  return (
    <form onSubmit={submit} className="mt-8">
      <fieldset disabled={Boolean(result) || answer.isPending}>
        <legend className="font-semibold">Choose one answer</legend>
        <div className="mt-3 space-y-2">
          {question.options.map((option) => {
            const isCorrect = result?.correctOptionKey === option.key;
            const isWrongPick = result && !result.correct && selected === option.key;
            return (
              <label
                key={option.key}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo-600 ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                    : isWrongPick
                      ? 'border-red-500 bg-red-50 dark:bg-red-950/40'
                      : selected === option.key
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60'
                }`}
              >
                <input
                  type="radio"
                  name="option"
                  value={option.key}
                  checked={selected === option.key}
                  onChange={() => setSelected(option.key)}
                  className="mt-1"
                />
                <span>
                  <span className="sr-only">Option {option.key}: </span>
                  {option.label}
                  {isCorrect && <span className="ml-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">Correct answer</span>}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {!result && (
        <div className="mt-6 flex items-center gap-3">
          <Button type="submit" busy={answer.isPending} disabled={!selected}>
            {answer.isPending ? 'Checking…' : 'Check answer'}
          </Button>
          {!selected && <span className="text-sm text-slate-600 dark:text-slate-400">Select an option first.</span>}
        </div>
      )}
      {answer.isError && (
        <p role="alert" className="mt-4 text-sm font-medium text-red-700 dark:text-red-400">
          Your answer was not checked. {describeError(answer.error)}
        </p>
      )}

      {result && (
        <section
          aria-live="polite"
          className={`mt-6 rounded-2xl border p-6 ${
            result.correct
              ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30'
              : 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30'
          }`}
        >
          <p className="text-lg font-semibold">{result.correct ? 'Correct.' : 'Not quite.'}</p>
          <div className="mt-3">
            <MarkdownContent markdown={result.explanationMarkdown} />
          </div>
          <div className="mt-4 flex gap-3">
            <Button variant="secondary" onClick={tryAgain}>
              Try again
            </Button>
            <Link
              to="/practice"
              className="inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300"
            >
              More questions
            </Link>
          </div>
        </section>
      )}
    </form>
  );
}

function CodingSamples({ question }: { question: PracticeQuestionDetail }) {
  return (
    <section className="mt-8 space-y-6">
      {!question.judgeAvailable && (
        <div
          role="note"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <p className="font-semibold">Code execution is unavailable in this build.</p>
          <p className="mt-1">
            Solve it in your own editor and compare your output with the examples below. Hidden test cases stay on the
            server, and no score or verified skill comes from this question.
          </p>
        </div>
      )}
      <div>
        <h2 className="font-semibold">Examples{question.language ? ` (${question.language})` : ''}</h2>
        <ol className="mt-3 space-y-4">
          {question.sampleCases.map((sample, index) => (
            <li key={index} className="grid gap-3 sm:grid-cols-2">
              <SampleBlock title={`Input ${index + 1}`} text={sample.input} />
              <SampleBlock title={`Expected output ${index + 1}`} text={sample.expected} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function SampleBlock({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">{title}</p>
      <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-900 p-3 text-sm text-slate-100">
        {text === '' ? '(empty)' : text}
      </pre>
    </div>
  );
}
