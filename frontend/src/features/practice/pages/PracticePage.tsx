import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { Badge } from '../../../components/form';
import { formatTemplate } from '../../../lib/i18n';
import { useTracks } from '../../learning/api';
import { useLearnText } from '../../learning/text';
import { PRACTICE_PAGE_SIZE, usePracticeQuestions } from '../api';
import { difficultyLabel, difficultyTone, kindLabel, listContext } from '../labels';
import type { PracticeQuestionSummary } from '../types';

const chipClass = (active: boolean) =>
  `rounded-full border px-3.5 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
    active
      ? 'border-emerald-700 bg-emerald-800 text-white shadow-xs dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
      : 'border-slate-300 bg-white/90 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/40'
  }`;

export function PracticePage() {
  const text = useLearnText();
  const [params, setParams] = useSearchParams();
  const skill = params.get('skill');
  const page = Math.max(0, Number.parseInt(params.get('page') ?? '0', 10) || 0);
  const questions = usePracticeQuestions(skill, page);
  const tracks = useTracks();

  const select = (next: string | null) => {
    const updated = new URLSearchParams();
    if (next) {
      updated.set('skill', next);
    }
    setParams(updated);
  };
  const goTo = (nextPage: number) => {
    const updated = new URLSearchParams(params);
    updated.set('page', String(nextPage));
    setParams(updated);
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-emerald-950/10 bg-gradient-to-br from-[#ebf7f3] via-[#f6fbf9] to-[#e4f3ee] dark:border-emerald-500/15 dark:from-[#061316] dark:via-[#07191a] dark:to-[#0a211e]">
        <div
          aria-hidden="true"
          className="bg-cb-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_60%_30%,black_30%,transparent_85%)]"
        />
        <div className="relative mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-14">
          <header className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
              {text.practice.eyebrow}
            </p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
              {text.practice.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">{text.practice.subtitle}</p>
          </header>

          {tracks.data && tracks.data.items.length > 0 && (
            <nav aria-label={text.practice.filterLabel} className="mt-8 flex flex-wrap gap-2">
              <button type="button" aria-pressed={!skill} className={chipClass(!skill)} onClick={() => select(null)}>
                {text.practice.allSkills}
              </button>
              {tracks.data.items.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  aria-pressed={skill === track.skill.slug}
                  className={chipClass(skill === track.skill.slug)}
                  onClick={() => select(track.skill.slug)}
                >
                  {track.skill.name}
                </button>
              ))}
            </nav>
          )}
        </div>
      </section>

      <section aria-label={text.practice.questionsLabel} className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {questions.isPending ? (
          <LoadingState label={text.practice.loading} />
        ) : questions.isError ? (
          <ErrorState error={questions.error} onRetry={() => void questions.refetch()} />
        ) : questions.data.items.length === 0 ? (
          <EmptyState title={text.practice.emptyTitle}>
            {skill ? text.practice.emptySkill : text.practice.emptyAll}
          </EmptyState>
        ) : (
          <>
            <p className="mb-3 text-sm font-medium text-slate-600 dark:text-slate-400">
              {formatTemplate(text.practice.count, { n: questions.data.total })}
            </p>
            <ol className="grid gap-3 md:grid-cols-2">
              {questions.data.items.map((question, index) => (
                <li key={question.id}>
                  <QuestionCard
                    question={question}
                    number={page * PRACTICE_PAGE_SIZE + index + 1}
                    context={listContext(skill, page)}
                  />
                </li>
              ))}
            </ol>
            <Pagination
              page={questions.data.page}
              total={questions.data.total}
              onPrevious={() => goTo(page - 1)}
              onNext={() => goTo(page + 1)}
            />
          </>
        )}
      </section>
    </>
  );
}

function QuestionCard({
  question,
  number,
  context,
}: {
  question: PracticeQuestionSummary;
  number: number;
  context: string;
}) {
  const text = useLearnText();
  return (
    <Link
      to={`/practice/${question.id}${context}`}
      className="group flex h-full gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
    >
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-800 ring-1 ring-emerald-200 tabular-nums dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800/70">
        {number}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge>{question.skill.name}</Badge>
          <Badge tone={difficultyTone[question.difficulty]}>{difficultyLabel(question.difficulty, text)}</Badge>
          <Badge tone="info">{kindLabel(question.kind, text)}</Badge>
          {question.label && <Badge tone="warning">{question.label}</Badge>}
        </span>
        <span className="mt-2 block font-medium text-slate-900 group-hover:text-emerald-800 dark:text-slate-100 dark:group-hover:text-emerald-300">
          {question.preview || text.practice.openQuestion}
        </span>
      </span>
    </Link>
  );
}

function Pagination({
  page,
  total,
  onPrevious,
  onNext,
}: {
  page: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const text = useLearnText();
  const pages = Math.max(1, Math.ceil(total / PRACTICE_PAGE_SIZE));
  if (pages <= 1) {
    return null;
  }
  const buttonClass =
    'rounded-full border border-slate-300 bg-white px-4 py-1.5 font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800';
  return (
    <nav aria-label={text.practice.pagesLabel} className="mt-6 flex items-center justify-between text-sm">
      <button type="button" disabled={page <= 0} onClick={onPrevious} className={buttonClass}>
        ← {text.practice.previousPage}
      </button>
      <span className="text-slate-600 dark:text-slate-400">
        {formatTemplate(text.practice.page, { n: page + 1, total: pages })}
      </span>
      <button type="button" disabled={page + 1 >= pages} onClick={onNext} className={buttonClass}>
        {text.practice.nextPage} →
      </button>
    </nav>
  );
}
