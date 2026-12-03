import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ApiError } from "../../../api/errors";
import { ErrorState, LoadingState } from "../../../components/feedback";
import { Badge, Button, FormAlert, formError } from "../../../components/form";
import { formatTemplate, useLanguage } from "../../../lib/i18n";
import { optionForKey } from "../../practice/labels";
import { MarkdownContent } from "../../learning/components/MarkdownContent";
import { useAttempt, useSaveAnswer, useSubmitAttempt } from "../api";
import {
  announcementFor,
  answeredCount,
  clockOffsetMs,
  formatCountdown,
  initialAnswers,
  remainingMs,
  timerTone,
} from "../logic";
import { useAssessmentText } from "../text";
import type { AttemptQuestion, AttemptView } from "../types";

type SaveState = "saving" | "saved" | "error";

/** Errors that mean the attempt is over on the server: show the result instead. */
const ENDED_CODES = new Set(["ATTEMPT_EXPIRED", "ATTEMPT_CLOSED"]);

/** `/tests/attempts/:attemptId`: the timed test workspace. */
export function AttemptPage() {
  const { attemptId = "" } = useParams();
  const text = useAssessmentText();
  const attempt = useAttempt(attemptId);

  if (attempt.isPending) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <LoadingState label={text.attempt.loading} />
      </div>
    );
  }
  if (attempt.isError) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <ErrorState
          error={attempt.error}
          onRetry={() => void attempt.refetch()}
        />
      </div>
    );
  }
  if (attempt.data.status !== "IN_PROGRESS") {
    return <Navigate to={`/tests/attempts/${attemptId}/result`} replace />;
  }
  return (
    <Workspace
      key={attempt.data.id}
      attempt={attempt.data}
      receivedAt={attempt.dataUpdatedAt}
    />
  );
}

function Workspace({
  attempt,
  receivedAt,
}: {
  attempt: AttemptView;
  receivedAt: number;
}) {
  const text = useAssessmentText();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const save = useSaveAnswer(attempt.id);
  const submit = useSubmitAttempt(attempt.id);
  const questions = attempt.questions;
  const total = questions.length;

  const [offset] = useState(() => clockOffsetMs(attempt.serverNow, receivedAt));
  const [deviceNow, setDeviceNow] = useState(() => Date.now());
  const [answers, setAnswers] = useState(() => initialAnswers(questions));
  const [saveStates, setSaveStates] = useState<Record<string, SaveState>>({});
  const [current, setCurrent] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [timeUp, setTimeUp] = useState(false);
  const submitted = useRef(false);

  const remaining = remainingMs(attempt.deadlineAt, deviceNow, offset);
  const answered = answeredCount(questions, answers);
  const question = questions[current];
  const resultPath = `/tests/attempts/${attempt.id}/result`;

  const finish = () => {
    if (submitted.current) return;
    submitted.current = true;
    submit
      .mutateAsync()
      .then(() => void navigate(resultPath, { replace: true }))
      .catch(() => {
        submitted.current = false;
      });
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  // One clock for the countdown, the minute announcements and the automatic submit at the deadline.
  useEffect(() => {
    let previous = remainingMs(attempt.deadlineAt, Date.now(), offset);
    const id = window.setInterval(() => {
      const now = Date.now();
      const left = remainingMs(attempt.deadlineAt, now, offset);
      const mark = announcementFor(previous, left);
      if (mark === 5) setAnnouncement(text.attempt.fiveMinutes);
      if (mark === 1) setAnnouncement(text.attempt.oneMinute);
      previous = left;
      setDeviceNow(now);
      if (left <= 0) {
        window.clearInterval(id);
        setTimeUp(true);
        finishRef.current();
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [
    attempt.deadlineAt,
    offset,
    text.attempt.fiveMinutes,
    text.attempt.oneMinute,
  ]);

  const choose = (questionId: string, optionKey: string) => {
    if (timeUp || submit.isPending) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionKey }));
    setSaveStates((prev) => ({ ...prev, [questionId]: "saving" }));
    save
      .mutateAsync({ questionId, optionKey })
      .then(() => setSaveStates((prev) => ({ ...prev, [questionId]: "saved" })))
      .catch((error: unknown) => {
        if (error instanceof ApiError && ENDED_CODES.has(error.code)) {
          void navigate(resultPath, { replace: true });
          return;
        }
        setSaveStates((prev) => ({ ...prev, [questionId]: "error" }));
      });
  };

  // Number keys choose an option of the open question, unless the student is typing or on another control.
  const chooseRef = useRef(choose);
  useEffect(() => {
    chooseRef.current = choose;
  });
  useEffect(() => {
    if (!question || confirming) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      const typing =
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (tag === "INPUT" && (target as HTMLInputElement).type !== "radio");
      if (typing || target?.isContentEditable) return;
      const option = optionForKey(
        event.key,
        question.options.map((o) => o.key),
      );
      if (option) {
        event.preventDefault();
        chooseRef.current(question.id, option);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [question, confirming]);

  const tone = timerTone(remaining);
  const timerClass =
    tone === "danger"
      ? "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
      : tone === "warning"
        ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
        : "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200";
  const unanswered = total - answered;
  const saveState = question ? saveStates[question.id] : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <p className="sr-only" aria-live="assertive">
        {announcement}
      </p>

      <div className="sticky top-[4.75rem] z-30 -mx-4 mt-4 border-b border-slate-200/80 bg-[#f5faf8]/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 dark:border-slate-800 dark:bg-[#060f12]/95">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
              {attempt.assessment.skill.name}
            </p>
            <h1 className="truncate text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
              {attempt.assessment.title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
              {formatTemplate(text.attempt.answered, { n: answered, total })}
            </span>
            <div
              role="timer"
              aria-label={formatTemplate(text.attempt.timerLabel, {
                time: formatCountdown(remaining),
              })}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-lg font-bold tabular-nums ${timerClass}`}
            >
              <span
                aria-hidden="true"
                className="font-sans text-xs font-semibold tracking-wide uppercase"
              >
                {text.attempt.timeLeft}
              </span>
              <span aria-hidden="true">{formatCountdown(remaining)}</span>
            </div>
          </div>
        </div>
      </div>

      {timeUp ? (
        <div className="mt-10">
          <LoadingState label={text.attempt.timeUp} />
          <FormAlert
            message={submit.isError ? formError(submit.error, lang) : null}
          />
          {submit.isError && (
            <Button className="mt-3" onClick={finish}>
              {text.attempt.submit}
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[15rem_1fr]">
          <aside className="lg:sticky lg:top-44 lg:self-start">
            <nav aria-label={text.attempt.paletteLabel}>
              <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {text.attempt.paletteLabel}
              </p>
              <ol className="grid grid-cols-8 gap-2 sm:grid-cols-10 lg:grid-cols-5">
                {questions.map((q, index) => {
                  const isAnswered = Boolean(answers[q.id]);
                  const isCurrent = index === current;
                  return (
                    <li key={q.id}>
                      <button
                        type="button"
                        onClick={() => setCurrent(index)}
                        aria-current={isCurrent ? "step" : undefined}
                        aria-label={formatTemplate(text.attempt.paletteItem, {
                          n: index + 1,
                          state: isAnswered
                            ? text.attempt.stateAnswered
                            : text.attempt.stateUnanswered,
                        })}
                        className={`inline-flex size-10 items-center justify-center rounded-xl border text-sm font-bold tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                          isAnswered
                            ? "border-emerald-700 bg-emerald-800 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950"
                            : "border-slate-300 bg-white text-slate-700 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        } ${isCurrent ? "ring-2 ring-emerald-500 ring-offset-2 ring-offset-[#f5faf8] dark:ring-offset-[#060f12]" : ""}`}
                      >
                        {index + 1}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
            <p className="mt-4 hidden text-xs text-slate-500 lg:block dark:text-slate-400">
              {text.attempt.shortcuts}
            </p>
          </aside>

          <div className="min-w-0">
            {question && (
              <QuestionPanel
                key={question.id}
                question={question}
                number={current + 1}
                total={total}
                selected={answers[question.id] ?? null}
                saveState={saveState}
                disabled={submit.isPending}
                onChoose={(key) => choose(question.id, key)}
              />
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={current === 0}
                  onClick={() => setCurrent((c) => c - 1)}
                >
                  ← {text.attempt.previous}
                </Button>
                <Button
                  variant="secondary"
                  disabled={current >= total - 1}
                  onClick={() => setCurrent((c) => c + 1)}
                >
                  {text.attempt.next} →
                </Button>
              </div>
              {!confirming && (
                <Button onClick={() => setConfirming(true)}>
                  {text.attempt.submit}
                </Button>
              )}
            </div>

            {confirming && (
              <div
                role="alertdialog"
                aria-labelledby="confirm-title"
                aria-describedby="confirm-body"
                className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 dark:border-emerald-800/70 dark:bg-emerald-950/30"
              >
                <h2
                  id="confirm-title"
                  className="font-bold text-slate-950 dark:text-white"
                >
                  {text.attempt.confirmTitle}
                </h2>
                <p
                  id="confirm-body"
                  className="mt-1 text-sm text-slate-700 dark:text-slate-300"
                >
                  {unanswered > 0
                    ? formatTemplate(text.attempt.confirmUnanswered, {
                        n: unanswered,
                      })
                    : text.attempt.confirmAll}
                </p>
                <FormAlert
                  message={
                    submit.isError ? formError(submit.error, lang) : null
                  }
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button autoFocus busy={submit.isPending} onClick={finish}>
                    {submit.isPending
                      ? text.attempt.submitting
                      : text.attempt.confirmSubmit}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={submit.isPending}
                    onClick={() => setConfirming(false)}
                  >
                    {text.attempt.keepWorking}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function QuestionPanel({
  question,
  number,
  total,
  selected,
  saveState,
  disabled,
  onChoose,
}: {
  question: AttemptQuestion;
  number: number;
  total: number;
  selected: string | null;
  saveState: SaveState | undefined;
  disabled: boolean;
  onChoose: (key: string) => void;
}) {
  const text = useAssessmentText();
  const headingId = `question-${question.id}`;
  return (
    <article aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center gap-2">
        <h2
          id={headingId}
          className="text-base font-bold text-slate-950 dark:text-white"
        >
          {formatTemplate(text.attempt.question, { n: number, total })}
        </h2>
        <Badge>
          {question.points === 1
            ? text.attempt.point
            : formatTemplate(text.attempt.points, { n: question.points })}
        </Badge>
        {question.label && <Badge tone="warning">{question.label}</Badge>}
        <span aria-live="polite" className="ml-auto text-sm">
          {saveState === "saving" && (
            <span className="text-slate-500 dark:text-slate-400">
              {text.attempt.saving}
            </span>
          )}
          {saveState === "saved" && (
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              ✓ {text.attempt.saved}
            </span>
          )}
          {saveState === "error" && (
            <span className="font-semibold text-red-700 dark:text-red-400">
              {text.attempt.saveFailed}
            </span>
          )}
        </span>
      </div>

      <div className="mt-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <MarkdownContent markdown={question.promptMarkdown} />
      </div>

      <fieldset className="mt-5" disabled={disabled}>
        <legend className="font-semibold text-slate-950 dark:text-white">
          {text.attempt.chooseOne}
        </legend>
        <div className="mt-3 space-y-2">
          {question.options.map((option, index) => {
            const isSelected = selected === option.key;
            return (
              <label
                key={option.key}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-emerald-700 ${
                  isSelected
                    ? "border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600 dark:bg-emerald-950/30"
                    : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/20"
                }`}
              >
                <input
                  type="radio"
                  name={`answer-${question.id}`}
                  value={option.key}
                  checked={isSelected}
                  onChange={() => onChoose(option.key)}
                  className="mt-1.5 accent-emerald-700"
                />
                <kbd
                  aria-hidden="true"
                  className={`inline-flex size-6 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold ${
                    isSelected
                      ? "border-emerald-600 bg-emerald-700 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950"
                      : "border-slate-300 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {index + 1}
                </kbd>
                <span className="pt-0.5">
                  <span className="sr-only">
                    {formatTemplate(text.attempt.option, { key: option.key })}
                    :{" "}
                  </span>
                  {option.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </article>
  );
}
