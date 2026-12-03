import type { ApplicationEvent } from '../../applications/types';
import type {
  ApplicationStatus,
  EmploymentType,
  ExperienceLevel,
  JobSkill,
  JobStatus,
  Match,
  WorkMode,
} from '../../jobs/types';

/** `RecruiterJobResponse`: one of the organization's own jobs, in any status. */
export interface RecruiterJob {
  id: string;
  organizationId: string;
  title: string;
  description: string;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  workMode: WorkMode;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  deadline: string;
  status: JobStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  skills: JobSkill[];
  applicationCount: number;
}

/** `JobRequest`. Deadline is an ISO UTC instant; salaries are whole BDT per month. */
export interface JobInput {
  title: string;
  description: string;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  workMode: WorkMode;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  deadline: string;
  skills: { skillId: string; required: boolean; minLevel: number }[];
}

export interface ApplicantSummary {
  id: string;
  studentId: string;
  studentName: string;
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
  matchAvailable: boolean;
  matchScore: number | null;
}

/** `ApplicantProfileResponse`: shared with the organization for its own applications. No CGPA. */
export interface ProfileForRecruiter {
  studentId: string;
  fullName: string;
  email: string;
  university: string | null;
  degree: string | null;
  department: string | null;
  semester: number | null;
  graduationYear: number | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  bio: string | null;
}

export interface RequirementSnapshot {
  jobId: string;
  jobTitle: string;
  organizationId: string;
  organizationName: string;
  deadline: string;
  skills: { skillId: string; slug: string; name: string; required: boolean; minLevel: number }[];
}

/** `RecruiterApplicationResponse`. The match uses the requirements snapshot and the candidate's current evidence. */
export interface RecruiterApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
  applicant: ProfileForRecruiter;
  match: Match;
  requirements: RequirementSnapshot;
  events: ApplicationEvent[];
  allowedStatuses: ApplicationStatus[];
}
