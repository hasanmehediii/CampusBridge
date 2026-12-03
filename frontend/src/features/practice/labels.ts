import type { Difficulty, QuestionKind } from './types';

export const difficultyTone: Record<Difficulty, 'success' | 'warning' | 'danger'> = {
  EASY: 'success',
  MEDIUM: 'warning',
  HARD: 'danger',
};

export function difficultyLabel(difficulty: Difficulty): string {
  return difficulty.charAt(0) + difficulty.slice(1).toLowerCase();
}

export function kindLabel(kind: QuestionKind): string {
  return kind === 'MCQ' ? 'Multiple choice' : 'Coding';
}
