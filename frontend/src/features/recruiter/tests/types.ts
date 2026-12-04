/** Company test DTOs from docs/openapi.yaml (Company tests). Recruiter types carry the answer key. */
import type { SkillRef } from '../../learning/types';

export type CompanyTestStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';
export type InvitationStatus = 'INVITED' | 'STARTED' | 'SUBMITTED' | 'EXPIRED' | 'GRADED';

export interface CompanyTestInput {
  title: string;
  descriptionMarkdown: string;
  skill: string;
  durationMinutes: number;
  passPercent: number;
}

export interface CompanyQuestionInput {
  promptMarkdown: string;
  options: string[];
  correctOption: number;
  points: number;
}

export interface CompanyTestSummary {
  id: string;
  title: string;
  skill: SkillRef;
  status: CompanyTestStatus;
  durationSeconds: number;
  passPercent: number;
  questionCount: number;
  totalPoints: number;
  invitedCount: number;
  gradedCount: number;
  createdAt: string;
  publishedAt: string | null;
}

export interface CompanyQuestion {
  id: string;
  position: number;
  promptMarkdown: string;
  points: number;
  options: { key: string; label: string }[];
  correctOptionKey: string;
}

export interface CompanyTestDetail {
  id: string;
  title: string;
  descriptionMarkdown: string;
  skill: SkillRef;
  status: CompanyTestStatus;
  durationSeconds: number;
  passPercent: number;
  questionCount: number;
  totalPoints: number;
  createdAt: string;
  publishedAt: string | null;
  questions: CompanyQuestion[];
}

export interface CompanyResult {
  invitationId: string;
  assessmentId: string;
  assessmentTitle: string;
  applicationId: string | null;
  studentId: string;
  studentName: string;
  status: InvitationStatus;
  invitedAt: string;
  expiresAt: string | null;
  attemptId: string | null;
  attemptStatus: 'IN_PROGRESS' | 'PENDING' | 'GRADED' | null;
  startedAt: string | null;
  endedAt: string | null;
  endedBy: 'SUBMIT' | 'EXPIRY' | null;
  outcome: 'PASSED' | 'FAILED' | 'PENDING' | null;
  earned: number | null;
  possible: number | null;
  percent: number | null;
  passPercent: number;
}

export interface InviteInput {
  applicationIds: string[];
  expiresAt: string;
}
