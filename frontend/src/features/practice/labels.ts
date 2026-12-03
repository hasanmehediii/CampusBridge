import { learnText, type LearnText } from '../learning/text';
import type { Difficulty, PracticeQuestionSummary, QuestionKind } from './types';

export const difficultyTone: Record<Difficulty, 'success' | 'warning' | 'danger'> = {
  EASY: 'success',
  MEDIUM: 'warning',
  HARD: 'danger',
};

export function difficultyLabel(difficulty: Difficulty, text: LearnText = learnText('en')): string {
  return difficulty === 'EASY' ? text.practice.easy : difficulty === 'MEDIUM' ? text.practice.medium : text.practice.hard;
}

export function kindLabel(kind: QuestionKind, text: LearnText = learnText('en')): string {
  return kind === 'MCQ' ? text.practice.mcq : text.practice.coding;
}

/** Where a question sits in a list page, with its neighbours on that page. */
export function positionInPage(items: readonly Pick<PracticeQuestionSummary, 'id'>[], questionId: string) {
  const index = items.findIndex((item) => item.id === questionId);
  return {
    index,
    previousId: index > 0 ? items[index - 1].id : null,
    nextId: index >= 0 && index < items.length - 1 ? items[index + 1].id : null,
  };
}

/** Maps a number key ("1".."9") to an option key, or null. */
export function optionForKey(key: string, optionKeys: readonly string[]): string | null {
  if (!/^[1-9]$/.test(key)) return null;
  return optionKeys[Number(key) - 1] ?? null;
}

/** Query string that keeps the question page aware of the list it came from, for next/previous. */
export function listContext(skill: string | null, page: number): string {
  const params = new URLSearchParams();
  if (skill) params.set('skill', skill);
  if (page > 0) params.set('page', String(page));
  const query = params.toString();
  return query ? `?${query}` : '';
}
