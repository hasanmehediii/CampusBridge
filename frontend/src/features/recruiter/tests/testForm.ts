import type { CompanyQuestionInput, CompanyTestDetail, CompanyTestInput } from './types';

/** Limits from docs/openapi.yaml; the server checks them again. */
export const MAX_QUESTIONS = 50;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;

export interface SettingsForm {
  title: string;
  descriptionMarkdown: string;
  skill: string;
  durationMinutes: string;
  passPercent: string;
}

export interface QuestionDraft {
  /** Local key for React lists; not sent to the server. */
  key: string;
  prompt: string;
  options: string[];
  correct: number;
  points: string;
}

export type FormErrors = Record<string, string>;

let nextKey = 0;
function newKey(): string {
  nextKey += 1;
  return `q${nextKey}`;
}

export function emptySettings(): SettingsForm {
  return { title: '', descriptionMarkdown: '', skill: '', durationMinutes: '30', passPercent: '60' };
}

export function settingsFromDetail(test: CompanyTestDetail): SettingsForm {
  return {
    title: test.title,
    descriptionMarkdown: test.descriptionMarkdown,
    skill: test.skill.slug,
    durationMinutes: String(Math.round(test.durationSeconds / 60)),
    passPercent: String(test.passPercent),
  };
}

export function emptyQuestion(): QuestionDraft {
  return { key: newKey(), prompt: '', options: ['', ''], correct: 0, points: '1' };
}

export function questionsFromDetail(test: CompanyTestDetail): QuestionDraft[] {
  return test.questions.map((q) => ({
    key: newKey(),
    prompt: q.promptMarkdown,
    options: q.options.map((o) => o.label),
    correct: Math.max(
      0,
      q.options.findIndex((o) => o.key === q.correctOptionKey),
    ),
    points: String(q.points),
  }));
}

function intIn(value: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(value.trim())) {
    return null;
  }
  const n = Number(value.trim());
  return n >= min && n <= max ? n : null;
}

export function validateSettings(form: SettingsForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.title.trim()) {
    errors.title = 'Enter a title';
  } else if (form.title.trim().length > 160) {
    errors.title = 'Use at most 160 characters';
  }
  if (!form.skill) {
    errors.skill = 'Choose the skill this test covers';
  }
  if (intIn(form.durationMinutes, 1, 240) === null) {
    errors.durationMinutes = 'Enter a whole number of minutes from 1 to 240';
  }
  if (intIn(form.passPercent, 0, 100) === null) {
    errors.passPercent = 'Enter a whole percentage from 0 to 100';
  }
  return errors;
}

export function settingsToInput(form: SettingsForm): CompanyTestInput {
  return {
    title: form.title.trim(),
    descriptionMarkdown: form.descriptionMarkdown.trim(),
    skill: form.skill,
    durationMinutes: Number(form.durationMinutes.trim()),
    passPercent: Number(form.passPercent.trim()),
  };
}

/** Errors keyed `questions`, `q{index}.prompt`, `q{index}.options`, `q{index}.points`. */
export function validateQuestions(questions: QuestionDraft[]): FormErrors {
  const errors: FormErrors = {};
  if (questions.length === 0) {
    errors.questions = 'Add at least one question';
  } else if (questions.length > MAX_QUESTIONS) {
    errors.questions = `Use at most ${MAX_QUESTIONS} questions`;
  }
  questions.forEach((q, i) => {
    if (!q.prompt.trim()) {
      errors[`q${i}.prompt`] = 'Enter the question';
    }
    const options = q.options.map((o) => o.trim());
    if (options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
      errors[`q${i}.options`] = `Give ${MIN_OPTIONS} to ${MAX_OPTIONS} options`;
    } else if (options.some((o) => !o)) {
      errors[`q${i}.options`] = 'Fill in every option or remove it';
    } else if (new Set(options).size !== options.length) {
      errors[`q${i}.options`] = 'Each option must be different';
    } else if (q.correct < 0 || q.correct >= options.length) {
      errors[`q${i}.options`] = 'Mark the correct option';
    }
    if (intIn(q.points, 1, 100) === null) {
      errors[`q${i}.points`] = 'Enter 1 to 100 points';
    }
  });
  return errors;
}

export function questionsToInput(questions: QuestionDraft[]): CompanyQuestionInput[] {
  return questions.map((q) => ({
    promptMarkdown: q.prompt.trim(),
    options: q.options.map((o) => o.trim()),
    correctOption: q.correct,
    points: Number(q.points.trim()),
  }));
}

/** Removes option `index`, keeping the same option marked correct where possible. */
export function removeOption(q: QuestionDraft, index: number): QuestionDraft {
  const options = q.options.filter((_, i) => i !== index);
  const correct = q.correct === index ? 0 : q.correct > index ? q.correct - 1 : q.correct;
  return { ...q, options, correct };
}

/** Moves question `index` up (-1) or down (+1). */
export function moveQuestion(questions: QuestionDraft[], index: number, by: -1 | 1): QuestionDraft[] {
  const target = index + by;
  if (target < 0 || target >= questions.length) {
    return questions;
  }
  const copy = [...questions];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}

