/** Job, skill and match DTOs from docs/openapi.yaml. */

export type EmploymentType = 'INTERNSHIP' | 'FULL_TIME' | 'PART_TIME';
export type ExperienceLevel = 'ENTRY' | 'JUNIOR' | 'MID';
export type WorkMode = 'ONSITE' | 'REMOTE' | 'HYBRID';
export type JobStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';
export type ApplicationStatus = 'APPLIED' | 'INVITED' | 'ASSESSED' | 'SHORTLISTED' | 'OFFERED' | 'REJECTED' | 'WITHDRAWN';
export type JobSort = 'RECENT' | 'DEADLINE' | 'MATCH';

export const EMPLOYMENT_TYPES: EmploymentType[] = ['INTERNSHIP', 'FULL_TIME', 'PART_TIME'];
export const EXPERIENCE_LEVELS: ExperienceLevel[] = ['ENTRY', 'JUNIOR', 'MID'];
export const WORK_MODES: WorkMode[] = ['ONSITE', 'REMOTE', 'HYBRID'];

/** `GET /api/v1/skills`. */
export interface Skill {
  id: string;
  slug: string;
  name: string;
  category: string;
}

export interface JobSkill {
  skillId: string;
  slug: string;
  name: string;
  required: boolean;
  minLevel: number;
}

export interface MatchSummary {
  available: boolean;
  score: number | null;
}

/** `PublicJobResponse`: a published job. `match` and the application fields are filled for students only. */
export interface PublicJob {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationWebsite: string | null;
  title: string;
  description: string;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  workMode: WorkMode;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  deadline: string;
  publishedAt: string;
  skills: JobSkill[];
  match: MatchSummary | null;
  applicationId: string | null;
  applicationStatus: ApplicationStatus | null;
}

export interface SkillMatch {
  skillId: string;
  slug: string;
  name: string;
  required: boolean;
  minLevel: number;
  weight: number;
  verifiedLevel: number;
  declaredLevel: number;
  evidenceAt: string | null;
  contributionPercent: number;
  met: boolean;
}

/** `MatchResponse`. `score` is null when the job lists no skills. */
export interface Match {
  jobId: string;
  available: boolean;
  score: number | null;
  skills: SkillMatch[];
  matched: string[];
  gaps: { skillId: string; slug: string; skill: string; required: boolean; verified: number; requiredLevel: number }[];
  recommendations: { skillSlug: string; skillName: string; trackSlug: string }[];
}
