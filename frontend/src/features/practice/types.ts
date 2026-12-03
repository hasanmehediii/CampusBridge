/** Practice DTOs from docs/openapi.yaml. Question payloads never contain answer keys or hidden cases. */
import type { SkillRef } from '../learning/types';

export type QuestionKind = 'MCQ' | 'CODING';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface PracticeQuestionSummary {
  id: string;
  kind: QuestionKind;
  label: string | null;
  difficulty: Difficulty;
  points: number;
  skill: SkillRef;
  preview: string;
}

export interface PracticeOption {
  key: string;
  label: string;
}

export interface SampleCase {
  input: string;
  expected: string;
}

export interface PracticeQuestionDetail {
  id: string;
  kind: QuestionKind;
  label: string | null;
  difficulty: Difficulty;
  points: number;
  skill: SkillRef;
  promptMarkdown: string;
  options: PracticeOption[];
  language: string | null;
  sampleCases: SampleCase[];
  judgeAvailable: boolean;
}

export interface PracticeAnswerResult {
  questionId: string;
  correct: boolean;
  correctOptionKey: string;
  explanationMarkdown: string;
}
