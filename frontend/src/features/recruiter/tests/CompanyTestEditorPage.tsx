import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../../components/feedback';
import {
  Button,
  ConfirmButton,
  fieldError,
  FormAlert,
  formError,
  SelectField,
  TextAreaField,
  TextField,
} from '../../../components/form';
import { Card, Page, PageHeader } from '../../../components/layout';
import { formatDateTime } from '../../../lib/format';
import { useSkillCatalog } from '../../jobs/api';
import { RequireApprovedOrg } from '../jobs/RequireApprovedOrg';
import { usePublishCompanyTest, useCompanyTest, useSaveCompanyTest, useSaveQuestions } from './api';
import { TestStatusBadge } from './badges';
import {
  emptyQuestion,
  emptySettings,
  MAX_OPTIONS,
  MAX_QUESTIONS,
  moveQuestion,
  questionsFromDetail,
  questionsToInput,
  removeOption,
  settingsFromDetail,
  settingsToInput,
  validateQuestions,
  validateSettings,
  type FormErrors,
  type QuestionDraft,
  type SettingsForm,
} from './testForm';
import type { CompanyTestDetail } from './types';

const linkClass =
  'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800';

/** `/recruiter/tests/new`: the settings of a new draft. Questions are added on the next page. */
export function NewCompanyTestPage() {
  return (
    <RequireApprovedOrg>
      {(orgId) => (
        <Page>
          <PageHeader
            title="New test"
            description="Saved as a draft. Add questions next, then publish it to invite applicants."
            back={{ to: '/recruiter/tests', label: 'Tests' }}
          />
          <SettingsEditor orgId={orgId} initial={emptySettings()} />
        </Page>
      )}
    </RequireApprovedOrg>
  );
}

/** `/recruiter/tests/:testId`: edit a draft, or read a published test with its answer key. */
export function CompanyTestPage() {
  return <RequireApprovedOrg>{(orgId) => <TestView orgId={orgId} />}</RequireApprovedOrg>;
}

function TestView({ orgId }: { orgId: string }) {
  const { testId = '' } = useParams();
  const test = useCompanyTest(orgId, testId);
  if (test.isPending) {
    return (
      <Page>
        <LoadingState label="Loading test…" />
      </Page>
    );
  }
  if (test.isError) {
    return (
      <Page>
        <ErrorState error={test.error} onRetry={() => void test.refetch()} />
      </Page>
    );
  }
  const data = test.data;
  const draft = data.status === 'DRAFT';
  return (
    <Page>
      <PageHeader
        title={data.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <TestStatusBadge status={data.status} />
            <span>
              {data.skill.name} · {Math.round(data.durationSeconds / 60)} min · pass {data.passPercent}% ·{' '}
              {data.questionCount} questions, {data.totalPoints} points
            </span>
          </span>
        }
        back={{ to: '/recruiter/tests', label: 'Tests' }}
        actions={
          draft ? (
            <PublishButton orgId={orgId} test={data} />
          ) : (
            <Link to={`/recruiter/tests/${data.id}/results`} className={linkClass}>
              Results
            </Link>
          )
        }
      />
      {draft ? (
        <div className="space-y-8">
          <section aria-labelledby="settings-heading">
            <h2 id="settings-heading" className="mb-3 text-lg font-semibold">
              Settings
            </h2>
            <SettingsEditor key={`s-${data.id}`} orgId={orgId} testId={data.id} initial={settingsFromDetail(data)} />
          </section>
          <section aria-labelledby="questions-heading">
            <h2 id="questions-heading" className="mb-3 text-lg font-semibold">
              Questions
            </h2>
            <QuestionsEditor key={`q-${data.id}`} orgId={orgId} test={data} />
          </section>
        </div>
      ) : (
        <PublishedQuestions test={data} />
      )}
    </Page>
  );
}

function PublishButton({ orgId, test }: { orgId: string; test: CompanyTestDetail }) {
  const publish = usePublishCompanyTest(orgId, test.id);
  return (
    <span className="flex flex-col items-end gap-2">
      <ConfirmButton
        label="Publish"
        confirmLabel="Publish and freeze"
        variant="primary"
        busy={publish.isPending}
        onConfirm={() => publish.mutate()}
      />
      <span className="text-xs text-slate-500 dark:text-slate-400">
        {test.questionCount === 0 ? 'Save at least one question first.' : 'Publishes the saved questions.'}
      </span>
      <FormAlert message={formError(publish.error)} />
    </span>
  );
}

function SettingsEditor({ orgId, testId, initial }: { orgId: string; testId?: string; initial: SettingsForm }) {
  const navigate = useNavigate();
  const catalog = useSkillCatalog();
  const save = useSaveCompanyTest(orgId, testId);
  const [form, setForm] = useState(initial);
  const [localErrors, setLocalErrors] = useState<FormErrors>({});
  const [saved, setSaved] = useState(false);

  const error = (field: string) => localErrors[field] ?? fieldError(save.error, field);

  function submit(event: FormEvent) {
    event.preventDefault();
    const errors = validateSettings(form);
    setLocalErrors(errors);
    setSaved(false);
    if (Object.keys(errors).length > 0) {
      return;
    }
    save.mutate(settingsToInput(form), {
      onSuccess: (test) => {
        setSaved(true);
        if (!testId) {
          void navigate(`/recruiter/tests/${test.id}`);
        }
      },
    });
  }

  return (
    <form onSubmit={submit} noValidate>
      <Card className="space-y-4">
        <FormAlert
          message={Object.keys(localErrors).length > 0 ? 'Check the highlighted fields.' : formError(save.error)}
        />
        <TextField
          label="Title"
          required
          maxLength={160}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          error={error('title')}
        />
        <TextAreaField
          label="Instructions for candidates (optional)"
          rows={4}
          maxLength={20000}
          value={form.descriptionMarkdown}
          onChange={(e) => setForm({ ...form, descriptionMarkdown: e.target.value })}
          error={error('descriptionMarkdown')}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField
            label="Skill"
            value={form.skill}
            onChange={(e) => setForm({ ...form, skill: e.target.value })}
            error={error('skill')}
            hint="What the test covers"
          >
            <option value="">Choose a skill</option>
            {(catalog.data ?? []).map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Time limit (minutes)"
            inputMode="numeric"
            required
            value={form.durationMinutes}
            onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
            error={error('durationMinutes')}
            hint="1 to 240"
          />
          <TextField
            label="Pass mark (%)"
            inputMode="numeric"
            required
            value={form.passPercent}
            onChange={(e) => setForm({ ...form, passPercent: e.target.value })}
            error={error('passPercent')}
            hint="0 to 100"
          />
        </div>
        {catalog.isError && <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />}
        <div className="flex items-center gap-3">
          <Button type="submit" busy={save.isPending}>
            {save.isPending ? 'Saving…' : testId ? 'Save settings' : 'Create draft'}
          </Button>
          {saved && testId && (
            <span role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
              Saved
            </span>
          )}
        </div>
      </Card>
    </form>
  );
}

function QuestionsEditor({ orgId, test }: { orgId: string; test: CompanyTestDetail }) {
  const save = useSaveQuestions(orgId, test.id);
  const [questions, setQuestions] = useState<QuestionDraft[]>(() =>
    test.questions.length > 0 ? questionsFromDetail(test) : [emptyQuestion()],
  );
  const [localErrors, setLocalErrors] = useState<FormErrors>({});
  const [saved, setSaved] = useState(false);

  function update(index: number, patch: Partial<QuestionDraft>) {
    setSaved(false);
    setQuestions(questions.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const errors = validateQuestions(questions);
    setLocalErrors(errors);
    setSaved(false);
    if (Object.keys(errors).length > 0) {
      return;
    }
    save.mutate(questionsToInput(questions), { onSuccess: () => setSaved(true) });
  }

  const total = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Multiple choice only: the code judge is turned off in this build, so coding questions cannot be graded. Mark
        the correct option of each question. Candidates never see it.
      </p>
      <FormAlert
        message={
          Object.keys(localErrors).length > 0
            ? (localErrors.questions ?? 'Check the highlighted questions.')
            : formError(save.error)
        }
      />
      <ol className="space-y-4">
        {questions.map((q, index) => (
          <li key={q.key}>
            <QuestionCard
              index={index}
              count={questions.length}
              question={q}
              errors={localErrors}
              onChange={(patch) => update(index, patch)}
              onMove={(by) => {
                setSaved(false);
                setQuestions(moveQuestion(questions, index, by));
              }}
              onRemove={() => {
                setSaved(false);
                setQuestions(questions.filter((_, i) => i !== index));
              }}
            />
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={questions.length >= MAX_QUESTIONS}
          onClick={() => {
            setSaved(false);
            setQuestions([...questions, emptyQuestion()]);
          }}
        >
          Add question
        </Button>
        <Button type="submit" busy={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save questions'}
        </Button>
        <span className="text-sm text-slate-600 dark:text-slate-400">
          {questions.length} questions · {total} points
        </span>
        {saved && (
          <span role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
            Saved
          </span>
        )}
      </div>
    </form>
  );
}

function QuestionCard({
  index,
  count,
  question,
  errors,
  onChange,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  question: QuestionDraft;
  errors: FormErrors;
  onChange: (patch: Partial<QuestionDraft>) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const n = index + 1;
  const optionsError = errors[`q${index}.options`];
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Question {n}</h3>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move question ${n} up`}>
            ↑
          </Button>
          <Button
            variant="secondary"
            disabled={index === count - 1}
            onClick={() => onMove(1)}
            aria-label={`Move question ${n} down`}
          >
            ↓
          </Button>
          <Button variant="secondary" disabled={count === 1} onClick={onRemove} aria-label={`Remove question ${n}`}>
            Remove
          </Button>
        </div>
      </div>
      <TextAreaField
        label="Question"
        rows={3}
        maxLength={20000}
        value={question.prompt}
        onChange={(e) => onChange({ prompt: e.target.value })}
        error={errors[`q${index}.prompt`]}
      />
      <fieldset>
        <legend className="text-sm font-medium">Options (select the correct one)</legend>
        <ul className="mt-2 space-y-2">
          {question.options.map((option, o) => (
            <li key={o} className="flex items-center gap-2">
              <input
                type="radio"
                name={`correct-${question.key}`}
                checked={question.correct === o}
                onChange={() => onChange({ correct: o })}
                aria-label={`Option ${o + 1} is correct`}
                className="size-4 accent-emerald-700"
              />
              <input
                type="text"
                value={option}
                maxLength={1000}
                onChange={(e) =>
                  onChange({ options: question.options.map((value, i) => (i === o ? e.target.value : value)) })
                }
                aria-label={`Question ${n}, option ${o + 1}`}
                aria-invalid={optionsError ? true : undefined}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <Button
                variant="secondary"
                disabled={question.options.length <= 2}
                onClick={() => onChange(removeOption(question, o))}
                aria-label={`Remove option ${o + 1} of question ${n}`}
              >
                ✕
              </Button>
            </li>
          ))}
        </ul>
        {optionsError && <p className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-300">{optionsError}</p>}
        <Button
          variant="secondary"
          className="mt-2"
          disabled={question.options.length >= MAX_OPTIONS}
          onClick={() => onChange({ options: [...question.options, ''] })}
        >
          Add option
        </Button>
      </fieldset>
      <div className="max-w-40">
        <TextField
          label="Points"
          inputMode="numeric"
          value={question.points}
          onChange={(e) => onChange({ points: e.target.value })}
          error={errors[`q${index}.points`]}
        />
      </div>
    </Card>
  );
}

function PublishedQuestions({ test }: { test: CompanyTestDetail }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Published {test.publishedAt ? formatDateTime(test.publishedAt) : ''}. A published test is frozen, so every
        candidate gets the same questions. Invite applicants from their page under{' '}
        <Link to="/recruiter/jobs" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
          Jobs
        </Link>
        .
      </p>
      {test.descriptionMarkdown && (
        <Card>
          <h2 className="text-sm font-semibold">Instructions for candidates</h2>
          <p className="mt-1 text-sm whitespace-pre-line text-slate-700 dark:text-slate-300">{test.descriptionMarkdown}</p>
        </Card>
      )}
      <ol className="space-y-3">
        {test.questions.map((q) => (
          <li key={q.id}>
            <Card>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Question {q.position + 1} · {q.points} {q.points === 1 ? 'point' : 'points'}
              </p>
              <p className="mt-1 whitespace-pre-line">{q.promptMarkdown}</p>
              <ul className="mt-3 space-y-1 text-sm">
                {q.options.map((o) => {
                  const correct = o.key === q.correctOptionKey;
                  return (
                    <li
                      key={o.key}
                      className={
                        correct ? 'font-semibold text-emerald-800 dark:text-emerald-300' : 'text-slate-700 dark:text-slate-300'
                      }
                    >
                      {o.key}. {o.label}
                      {correct && ' (correct)'}
                    </li>
                  );
                })}
              </ul>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
