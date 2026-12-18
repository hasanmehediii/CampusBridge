/** Practice DTOs from docs/openapi.yaml. Question payloads never contain answer keys or hidden cases. */
import type { SkillRef } from '../learning/types';

export type QuestionKind = 'MCQ' | 'CODING';
export type CodingLanguage = 'python3' | 'java' | 'javascript';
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
  demoOutput?: string | null;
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
  availableLanguages: CodingLanguage[];
}

export interface PracticeAnswerResult {
  questionId: string;
  correct: boolean;
  correctOptionKey: string;
  explanationMarkdown: string;
}

export type CodeRunMode = 'SAMPLES' | 'CUSTOM' | 'GRADE';
export type CodeCaseStatus = 'ACCEPTED' | 'WRONG_ANSWER' | 'TIME_LIMIT' | 'MEMORY_LIMIT' | 'COMPILE_ERROR' | 'RUNTIME_ERROR';

export interface CustomCodeCase {
  input: string;
  expected: string | null;
}

export interface CodeRunRequest {
  source: string;
  mode: CodeRunMode;
  language?: CodingLanguage;
  cases?: CustomCodeCase[];
}

export interface CodeCaseResult extends CustomCodeCase {
  status: CodeCaseStatus;
  stdout: string;
  stderr: string;
  compileOutput: string;
}

export interface CodeRunResult {
  mode: CodeRunMode;
  passed: boolean | null;
  cases: CodeCaseResult[];
}
