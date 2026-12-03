import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { Badge } from '../../../components/form';
import { useTracks } from '../../learning/api';
import { PRACTICE_PAGE_SIZE, usePracticeQuestions } from '../api';
import { difficultyLabel, difficultyTone, kindLabel } from '../labels';
import type { PracticeQuestionSummary } from '../types';

const chipClass = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
    active
      ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500'
      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
  }`;

export function PracticePage() {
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">Practice</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Practice questions</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          Answer a question and get feedback with an explanation straight away. Practice is not graded and does not
          verify a skill; pass a track assessment for that.
        </p>
      </header>

      {tracks.data && tracks.data.items.length > 0 && (
        <nav aria-label="Filter by skill" className="mt-8 flex flex-wrap gap-2">
          <button type="button" aria-pressed={!skill} className={chipClass(!skill)} onClick={() => select(null)}>
            All skills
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

      <section aria-label="Questions" className="mt-8">
        {questions.isPending ? (
          <LoadingState label="Loading questions…" />
        ) : questions.isError ? (
          <ErrorState error={questions.error} onRetry={() => void questions.refetch()} />
        ) : questions.data.items.length === 0 ? (
          <EmptyState title="No practice questions here yet.">
            {skill ? 'Try another skill.' : 'Practice questions appear once learning content is loaded.'}
          </EmptyState>
        ) : (
          <>
            <ol className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {questions.data.items.map((question) => (
                <li key={question.id}>
                  <QuestionRow question={question} />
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
    </div>
  );
}

function QuestionRow({ question }: { question: PracticeQuestionSummary }) {
  return (
    <Link
      to={`/practice/${question.id}`}
      className="block px-5 py-4 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 dark:hover:bg-slate-800/60"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{question.skill.name}</Badge>
        <Badge tone={difficultyTone[question.difficulty]}>{difficultyLabel(question.difficulty)}</Badge>
        <Badge>{kindLabel(question.kind)}</Badge>
        {question.label && <Badge tone="warning">{question.label}</Badge>}
      </div>
      <p className="mt-2 font-medium">{question.preview || 'Open question'}</p>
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
  const pages = Math.max(1, Math.ceil(total / PRACTICE_PAGE_SIZE));
  if (pages <= 1) {
    return null;
  }
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-sm">
      <button
        type="button"
        disabled={page <= 0}
        onClick={onPrevious}
        className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium disabled:opacity-50 dark:border-slate-700"
      >
        Previous
      </button>
      <span className="text-slate-600 dark:text-slate-400">
        Page {page + 1} of {pages}
      </span>
      <button
        type="button"
        disabled={page + 1 >= pages}
        onClick={onNext}
        className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium disabled:opacity-50 dark:border-slate-700"
      >
        Next
      </button>
    </nav>
  );
}
