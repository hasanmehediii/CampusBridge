/** Assessment DTOs from docs/openapi.yaml. No payload carries answer keys or per-question correctness. */
import type { SkillRef } from '../learning/types';

export type StandingState = 'NOT_STARTED' | 'IN_PROGRESS' | 'PASSED' | 'FAILED';
export type AttemptStatus = 'IN_PROGRESS' | 'PENDING' | 'GRADED';
export type AttemptOutcome = 'PASSED' | 'FAILED' | 'PENDING';

export interface StudentStanding {
  state: StandingState;
  openAttemptId: string | null;
  lastAttemptId: string | null;
  bestPercent: number | null;
  attemptCount: number;
  retakeAvailableAt: string | null;
}

export interface AssessmentSummary {
  id: string;
  title: string;
  skill: SkillRef;
  level: number;
  durationSeconds: number;
  passPercent: number;
  questionCount: number;
  totalPoints: number;
  standing: StudentStanding;
}

export type AssessmentType = 'PLATFORM' | 'COMPANY';

/** `level` is 0 for a company test. */
export interface AssessmentRef {
  id: string;
  type: AssessmentType;
  title: string;
  skill: SkillRef;
  level: number;
  passPercent: number;
}

export interface AttemptOption {
  key: string;
  label: string;
}

export interface AttemptQuestion {
  id: string;
  position: number;
  kind: 'MCQ' | 'CODING';
  label: string | null;
  points: number;
  promptMarkdown: string;
  options: AttemptOption[];
  selectedOptionKey: string | null;
}

export interface AttemptView {
  id: string;
  assessment: AssessmentRef;
  status: AttemptStatus;
  startedAt: string;
  deadlineAt: string;
  serverNow: string;
  questions: AttemptQuestion[];
}

export interface SavedAnswer {
  questionId: string;
  optionKey: string;
  savedAt: string;
}

export interface EvidenceRef {
  skill: SkillRef;
  level: number;
  verifiedLevel: number;
}

export interface AttemptResult {
  id: string;
  assessment: AssessmentRef;
  status: AttemptStatus;
  outcome: AttemptOutcome | null;
  earned: number | null;
  possible: number;
  percent: number;
  answeredCount: number;
  questionCount: number;
  startedAt: string;
  endedAt: string | null;
  endedBy: 'SUBMIT' | 'EXPIRY' | null;
  gradedAt: string | null;
  evidence: EvidenceRef | null;
  retakeAvailableAt: string | null;
}

export interface EvidenceItem {
  id: string;
  skill: SkillRef;
  level: number;
  percent: number;
  assessmentId: string;
  assessmentTitle: string;
  attemptId: string;
  createdAt: string;
}

export type InvitationStatus = 'INVITED' | 'STARTED' | 'SUBMITTED' | 'EXPIRED' | 'GRADED';

/** A company test the signed-in student was invited to. Never carries answer keys. */
export interface StudentInvitation {
  id: string;
  assessmentId: string;
  applicationId: string | null;
  title: string;
  skill: SkillRef;
  organizationName: string;
  jobTitle: string | null;
  durationSeconds: number;
  passPercent: number;
  questionCount: number;
  status: InvitationStatus;
  invitedAt: string;
  expiresAt: string | null;
  attemptId: string | null;
  attemptStatus: AttemptStatus | null;
  outcome: AttemptOutcome | null;
  percent: number | null;
}
