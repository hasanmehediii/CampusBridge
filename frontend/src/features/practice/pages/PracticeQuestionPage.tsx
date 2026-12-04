import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { describeError } from '../../../api/errors';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { Badge, Button } from '../../../components/form';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { useTheme } from '../../../lib/theme';
import { ArrowIcon } from '../../learning/components/icons';
import { MarkdownContent } from '../../learning/components/MarkdownContent';
import { useLearnText } from '../../learning/text';
import { PRACTICE_PAGE_SIZE, usePracticeAnswer, usePracticeQuestion, usePracticeQuestions } from '../api';
import { difficultyLabel, difficultyTone, kindLabel, listContext, optionForKey, positionInPage } from '../labels';
import type { PracticeQuestionDetail } from '../types';
import { browserStorage, editorLanguage, loadDraft, saveDraft, starterCode } from '../editor/code';

// Monaco is large, so it loads only when a coding question opens. If its chunk fails, a plain textarea stands in.
const CodeEditor = lazy(() =>
  import('../editor/CodeEditor').catch(() => import('../editor/PlainCodeEditor')),
);

export function PracticeQuestionPage() {
  const { questionId = '' } = useParams();
  const [params] = useSearchParams();
  const skill = params.get('skill');
  const page = Math.max(0, Number.parseInt(params.get('page') ?? '0', 10) || 0);
  const question = usePracticeQuestion(questionId);
  const text = useLearnText();

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="bg-cb-grid pointer-events-none absolute inset-x-0 top-0 h-72 [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />
      <div className="relative mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <Link
          to={`/practice${listContext(skill, page)}`}
          className="text-sm font-medium text-emerald-700 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-emerald-300"
        >
          ← {text.practice.back}
        </Link>
        <div className="mt-6">
          {question.isPending ? (
            <LoadingState label={text.practice.loadingQuestion} />
          ) : question.isError ? (
            <ErrorState error={question.error} onRetry={() => void question.refetch()} />
          ) : (
            <QuestionContent key={question.data.id} question={question.data} skill={skill} page={page} />
          )}
        </div>
      </div>
    </div>
  );
}

function QuestionContent({
  question,
  skill,
  page,
}: {
  question: PracticeQuestionDetail;
  skill: string | null;
  page: number;
}) {
  const text = useLearnText();
  return (
    <article>
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{question.skill.name}</Badge>
          <Badge tone={difficultyTone[question.difficulty]}>{difficultyLabel(question.difficulty, text)}</Badge>
          {question.label && <Badge tone="warning">{question.label}</Badge>}
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
          {formatTemplate(text.practice.question, { kind: kindLabel(question.kind, text) })}
        </h1>
      </header>

      <div className="mt-6 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <MarkdownContent markdown={question.promptMarkdown} />
      </div>

      {question.kind === 'MCQ' ? <McqAnswer question={question} /> : <CodingSamples question={question} />}

      <QuestionNavigation questionId={question.id} skill={skill} page={page} />
    </article>
  );
}

/** Previous/next within the list the student came from, crossing page boundaries when needed. */
function QuestionNavigation({ questionId, skill, page }: { questionId: string; skill: string | null; page: number }) {
  const text = useLearnText();
  const list = usePracticeQuestions(skill, page);
  const items = list.data?.items ?? [];
  const { index, previousId, nextId } = positionInPage(items, questionId);
  const total = list.data?.total ?? 0;
  const needsPrevious = index === 0 && page > 0;
  const needsNext = index >= 0 && index === items.length - 1 && (page + 1) * PRACTICE_PAGE_SIZE < total;
  const previousPage = usePracticeQuestions(skill, page - 1, needsPrevious);
  const nextPage = usePracticeQuestions(skill, page + 1, needsNext);

  if (index < 0) {
    return null;
  }
  const previous = previousId
    ? { id: previousId, page }
    : needsPrevious && previousPage.data?.items.length
      ? { id: previousPage.data.items[previousPage.data.items.length - 1].id, page: page - 1 }
      : null;
  const next = nextId
    ? { id: nextId, page }
    : needsNext && nextPage.data?.items.length
      ? { id: nextPage.data.items[0].id, page: page + 1 }
      : null;
  const linkClass =
    'inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/40';

  return (
    <nav
      aria-label={text.practice.questionsLabel}
      className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 dark:border-slate-800"
    >
      {previous ? (
        <Link to={`/practice/${previous.id}${listContext(skill, previous.page)}`} className={linkClass}>
          <ArrowIcon direction="left" className="size-4" />
          {text.practice.previous}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-slate-500 tabular-nums dark:text-slate-400">
        {formatTemplate(text.practice.position, { n: page * PRACTICE_PAGE_SIZE + index + 1, total })}
      </span>
      {next ? (
        <Link to={`/practice/${next.id}${listContext(skill, next.page)}`} className={linkClass}>
          {text.practice.next}
          <ArrowIcon direction="right" className="size-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

function McqAnswer({ question }: { question: PracticeQuestionDetail }) {
  const text = useLearnText();
  const { lang } = useLanguage();
  const [selected, setSelected] = useState<string | null>(null);
  const answer = usePracticeAnswer(question.id);
  const result = answer.data;
  const formRef = useRef<HTMLFormElement>(null);
  const options = question.options;

  // Number keys choose an option and Enter checks it, unless the user is typing or on another control.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || result || answer.isPending) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      const typing = tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && (target as HTMLInputElement).type !== 'radio');
      if (typing || target?.isContentEditable) return;
      const option = optionForKey(
        event.key,
        options.map((o) => o.key),
      );
      if (option) {
        event.preventDefault();
        setSelected(option);
        return;
      }
      if (event.key === 'Enter' && selected && tag !== 'BUTTON' && tag !== 'A') {
        event.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options, result, answer.isPending, selected]);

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
    <form ref={formRef} onSubmit={submit} className="mt-8">
      <fieldset disabled={Boolean(result) || answer.isPending}>
        <legend className="font-semibold text-slate-950 dark:text-white">{text.practice.chooseOne}</legend>
        <div className="mt-3 space-y-2">
          {question.options.map((option, index) => {
            const isCorrect = result?.correctOptionKey === option.key;
            const isWrongPick = result && !result.correct && selected === option.key;
            return (
              <label
                key={option.key}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-emerald-700 ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                    : isWrongPick
                      ? 'border-red-500 bg-red-50 dark:bg-red-950/40'
                      : selected === option.key
                        ? 'border-emerald-600 bg-white ring-1 ring-emerald-600 dark:bg-slate-900'
                        : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/20'
                }`}
              >
                <input
                  type="radio"
                  name="option"
                  value={option.key}
                  checked={selected === option.key}
                  onChange={() => setSelected(option.key)}
                  className="mt-1.5 accent-emerald-700"
                />
                <kbd
                  aria-hidden="true"
                  className={`inline-flex size-6 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold ${
                    selected === option.key || isCorrect
                      ? 'border-emerald-600 bg-emerald-700 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                      : 'border-slate-300 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {index + 1}
                </kbd>
                <span className="pt-0.5">
                  <span className="sr-only">{formatTemplate(text.practice.option, { key: option.key })}: </span>
                  {option.label}
                  {isCorrect && (
                    <span className="ml-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      {text.practice.correctAnswer}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {!result && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button type="submit" busy={answer.isPending} disabled={!selected} className="rounded-full px-5">
            {answer.isPending ? text.practice.checking : text.practice.check}
          </Button>
          <span className="text-sm text-slate-600 dark:text-slate-400">
            {selected ? formatTemplate(text.practice.shortcuts, { n: question.options.length }) : text.practice.selectFirst}
          </span>
        </div>
      )}
      {answer.isError && (
        <p role="alert" className="mt-4 text-sm font-medium text-red-700 dark:text-red-400">
          {text.practice.notChecked} {describeError(answer.error, lang)}
        </p>
      )}

      {result && (
        <section
          aria-live="polite"
          className={`mt-6 rounded-3xl border p-6 ${
            result.correct
              ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:border-emerald-800 dark:from-emerald-950/50 dark:via-slate-900 dark:to-teal-950/40'
              : 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30'
          }`}
        >
          <p className="text-lg font-semibold">{result.correct ? text.practice.correct : text.practice.incorrect}</p>
          <div className="mt-3">
            <MarkdownContent markdown={result.explanationMarkdown} />
          </div>
          <div className="mt-4 flex gap-3">
            <Button variant="secondary" onClick={tryAgain} className="rounded-full">
              {text.practice.tryAgain}
            </Button>
          </div>
        </section>
      )}
    </form>
  );
}

function CodingSamples({ question }: { question: PracticeQuestionDetail }) {
  const text = useLearnText();
  return (
    <section className="mt-8 space-y-6">
      {!question.judgeAvailable && (
        <div
          role="note"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <p className="font-semibold">{text.practice.judgeTitle}</p>
          <p className="mt-1">{text.practice.judgeBody}</p>
        </div>
      )}
      <CodingWorkspace question={question} />
      <div>
        <h2 className="font-semibold">
          {text.practice.examples}
          {question.language ? ` (${question.language})` : ''}
        </h2>
        <ol className="mt-3 space-y-4">
          {question.sampleCases.map((sample, index) => (
            <li key={index} className="grid gap-3 sm:grid-cols-2">
              <SampleBlock title={formatTemplate(text.practice.input, { n: index + 1 })} text={sample.input} />
              <SampleBlock title={formatTemplate(text.practice.expected, { n: index + 1 })} text={sample.expected} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function CodingWorkspace({ question }: { question: PracticeQuestionDetail }) {
  const text = useLearnText();
  const { theme } = useTheme();
  const language = editorLanguage(question.language);
  const starter = starterCode(question.language, text.practice.starterHeader);
  const [code, setCode] = useState(() => loadDraft(browserStorage(), question.id) ?? starter);
  const reasonId = `judge-reason-${question.id}`;
  const dirty = code !== starter && code.trim() !== '';

  useEffect(() => {
    const timer = window.setTimeout(
      () => saveDraft(browserStorage(), question.id, code === starter ? '' : code),
      400,
    );
    return () => window.clearTimeout(timer);
  }, [code, question.id, starter]);

  return (
    <section aria-labelledby={`workspace-${question.id}`}>
      <h2 id={`workspace-${question.id}`} className="font-semibold">
        {text.practice.workspaceTitle}
        {question.language ? ` (${question.language})` : ''}
      </h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{text.practice.tabHint}</p>
      <div className="mt-3 overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
        <Suspense fallback={<LoadingState label={text.practice.loadingEditor} />}>
          <CodeEditor
            value={code}
            onChange={setCode}
            language={language}
            dark={theme === 'dark'}
            ariaLabel={formatTemplate(text.practice.editorLabel, { language: question.language ?? 'text' })}
          />
        </Suspense>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button disabled aria-describedby={reasonId}>
          {text.practice.run}
        </Button>
        <Button variant="secondary" disabled aria-describedby={reasonId}>
          {text.practice.submitCode}
        </Button>
        <Button variant="secondary" disabled={!dirty} onClick={() => setCode(starter)}>
          {text.practice.clearDraft}
        </Button>
        {dirty && <span className="text-xs text-slate-500 dark:text-slate-400">{text.practice.draftSaved}</span>}
      </div>
      <p id={reasonId} className="mt-2 text-sm text-amber-900 dark:text-amber-200">
        {text.practice.disabledReason}
      </p>
    </section>
  );
}

function SampleBlock({ title, text }: { title: string; text: string }) {
  const labels = useLearnText();
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">{title}</p>
      <pre className="mt-1 overflow-x-auto rounded-xl bg-slate-950 p-3 text-sm text-emerald-100">
        {text === '' ? labels.practice.empty : text}
      </pre>
    </div>
  );
}
