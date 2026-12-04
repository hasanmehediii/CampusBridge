import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { describeError } from '../../../api/errors';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { OptionList } from '../../../components/OptionList';
import { Badge, Button } from '../../../components/form';
import { useAnswerKeys } from '../../../hooks/useAnswerKeys';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { ArrowIcon } from '../../learning/components/icons';
import { MarkdownContent } from '../../learning/components/MarkdownContent';
import { useLearnText } from '../../learning/text';
import { PRACTICE_PAGE_SIZE, usePracticeAnswer, usePracticeQuestion, usePracticeQuestions } from '../api';
import { difficultyLabel, difficultyTone, kindLabel, listContext, positionInPage } from '../labels';
import type { PracticeQuestionDetail } from '../types';
import { CodingWorkspace } from '../editor/CodingWorkspace';

export function PracticeQuestionPage() {
  const { questionId = '' } = useParams();
  const [params] = useSearchParams();
  const skill = params.get('skill');
  const page = Math.max(0, Number.parseInt(params.get('page') ?? '0', 10) || 0);
  const question = usePracticeQuestion(questionId);
  const text = useLearnText();

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-8 sm:pt-8">
      <div className={question.data?.kind === 'CODING' ? '' : 'mx-auto max-w-4xl'}>
        <Link
          to={`/practice${listContext(skill, page)}`}
          className="inline-flex items-center gap-2 rounded-lg py-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 dark:text-slate-300 dark:hover:text-emerald-300"
        >
          <ArrowIcon direction="left" className="size-4" />
          {text.practice.back}
        </Link>
        <div className="mt-3 sm:mt-4">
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
  const coding = question.kind === 'CODING';
  const kind = formatTemplate(text.practice.question, { kind: kindLabel(question.kind, text) });
  // Promote a plain opening Markdown heading and leave formatted titles to the Markdown renderer.
  const openingTitle = coding ? /^# ([^\r\n`*_[\]<>#]+)\r?\n/.exec(question.promptMarkdown) : null;
  const prompt = openingTitle ? question.promptMarkdown.slice(openingTitle[0].length).trimStart() : question.promptMarkdown;

  return (
    <article aria-labelledby="practice-question-title">
      <header className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-[#102a28] via-[#103c35] to-[#0b4d40] px-5 py-6 text-white sm:px-8 sm:py-7">
        <div aria-hidden="true" className="bg-cb-grid pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:linear-gradient(to_left,black,transparent_78%)]" />
        {openingTitle && <p className="text-xs font-bold tracking-[0.16em] text-emerald-200 uppercase">{kind}</p>}
        <h1 id="practice-question-title" className="mt-1 text-3xl font-extrabold tracking-tight wrap-break-word sm:text-4xl">
          {openingTitle?.[1].trim() || kind}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-50 ring-1 ring-white/20">
            {question.skill.name}
          </span>
          <Badge tone={difficultyTone[question.difficulty]}>{difficultyLabel(question.difficulty, text)}</Badge>
          {question.label && <Badge tone="warning">{question.label}</Badge>}
        </div>
      </header>

      <div className={`mt-4 grid items-start gap-4 sm:mt-6 sm:gap-6 ${coding ? 'lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]' : ''}`}>
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          {coding && (
            <h2 className="mb-4 border-b border-slate-200 pb-3 text-base font-bold text-slate-950 dark:border-slate-800 dark:text-white">
              {text.practice.problem}
            </h2>
          )}
          <MarkdownContent markdown={prompt} />
        </div>
        {coding ? <CodingWorkspace question={question} /> : <McqAnswer question={question} />}
      </div>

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
    'inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:px-4 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/40';

  return (
    <nav
      aria-label={text.practice.questionsLabel}
      className="mt-6 grid grid-cols-2 items-center gap-3 border-t border-slate-200 pt-4 sm:grid-cols-[1fr_auto_1fr] sm:pt-5 dark:border-slate-800"
    >
      {previous ? (
        <Link to={`/practice/${previous.id}${listContext(skill, previous.page)}`} className={`${linkClass} sm:justify-self-start`}>
          <ArrowIcon direction="left" className="size-4 shrink-0" />
          {text.practice.previous}
        </Link>
      ) : (
        <span />
      )}
      <span className="col-span-2 row-start-1 text-center text-sm text-slate-600 tabular-nums sm:col-span-1 sm:col-start-2 dark:text-slate-400">
        {formatTemplate(text.practice.position, { n: page * PRACTICE_PAGE_SIZE + index + 1, total })}
      </span>
      {next ? (
        <Link to={`/practice/${next.id}${listContext(skill, next.page)}`} className={`${linkClass} justify-self-end`}>
          {text.practice.next}
          <ArrowIcon direction="right" className="size-4 shrink-0" />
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
  const optionKeys = useMemo(() => question.options.map((o) => o.key), [question.options]);

  // Number keys choose an option and Enter checks it, unless the user is typing or on another control.
  useAnswerKeys({
    enabled: !result && !answer.isPending,
    optionKeys,
    onChoose: setSelected,
    onEnter: () => {
      if (!selected) return false;
      formRef.current?.requestSubmit();
      return true;
    },
  });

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
    <form ref={formRef} onSubmit={submit} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <fieldset disabled={Boolean(result) || answer.isPending} className="min-w-0">
        <legend className="w-full border-b border-slate-200 pb-3 font-bold text-slate-950 dark:border-slate-800 dark:text-white">{text.practice.chooseOne}</legend>
        <OptionList
          name="option"
          options={question.options}
          selected={selected}
          onChoose={setSelected}
          srPrefix={(key) => formatTemplate(text.practice.option, { key })}
          stateOf={(key) =>
            result?.correctOptionKey === key
              ? 'correct'
              : result && !result.correct && selected === key
                ? 'wrong'
                : selected === key
                  ? 'selected'
                  : 'idle'
          }
          note={(key) => (result?.correctOptionKey === key ? text.practice.correctAnswer : null)}
        />
      </fieldset>

      {!result && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button type="submit" busy={answer.isPending} disabled={!selected} className="px-5">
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
