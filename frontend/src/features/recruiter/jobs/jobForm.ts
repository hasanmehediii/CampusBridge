import { fromLocalInputValue, toLocalInputValue } from '../../../lib/format';
import type { EmploymentType, ExperienceLevel, WorkMode } from '../../jobs/types';
import type { JobInput, RecruiterJob } from './types';

export interface SkillRow {
  skillId: string;
  required: boolean;
  minLevel: number;
}

/** Editor state. Numbers and dates stay as input strings until submitted. */
export interface JobFormState {
  title: string;
  description: string;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  workMode: WorkMode;
  location: string;
  salaryMin: string;
  salaryMax: string;
  deadline: string;
  skills: SkillRow[];
}

export const MAX_JOB_SKILLS = 15;

export function emptyJobForm(now: Date = new Date()): JobFormState {
  const deadline = new Date(now.getTime() + 30 * 86_400_000);
  deadline.setHours(23, 59, 0, 0);
  return {
    title: '',
    description: '',
    employmentType: 'FULL_TIME',
    experienceLevel: 'ENTRY',
    workMode: 'ONSITE',
    location: '',
    salaryMin: '',
    salaryMax: '',
    deadline: toLocalInputValue(deadline.toISOString()),
    skills: [],
  };
}

export function jobToForm(job: RecruiterJob): JobFormState {
  return {
    title: job.title,
    description: job.description,
    employmentType: job.employmentType,
    experienceLevel: job.experienceLevel,
    workMode: job.workMode,
    location: job.location,
    salaryMin: job.salaryMin === null ? '' : String(job.salaryMin),
    salaryMax: job.salaryMax === null ? '' : String(job.salaryMax),
    deadline: toLocalInputValue(job.deadline),
    skills: job.skills.map((s) => ({ skillId: s.skillId, required: s.required, minLevel: s.minLevel })),
  };
}

function salary(value: string): number | null | 'invalid' {
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  const n = Number(trimmed);
  return Number.isInteger(n) && n >= 0 ? n : 'invalid';
}

/**
 * Converts the form to the API request, or returns field messages for input that cannot be sent at all.
 * Business rules (future deadline, salary order, known skills) are checked by the server.
 */
export function formToInput(form: JobFormState): { input: JobInput } | { errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const deadline = fromLocalInputValue(form.deadline);
  if (!deadline) {
    errors.deadline = 'Choose a date and time';
  }
  const salaryMin = salary(form.salaryMin);
  const salaryMax = salary(form.salaryMax);
  if (salaryMin === 'invalid') {
    errors.salaryMin = 'Use a whole number of BDT';
  }
  if (salaryMax === 'invalid') {
    errors.salaryMax = 'Use a whole number of BDT';
  }
  const chosen = form.skills.filter((s) => s.skillId !== '');
  if (new Set(chosen.map((s) => s.skillId)).size !== chosen.length) {
    errors.skills = 'Each skill can be listed once';
  }
  if (Object.keys(errors).length > 0 || deadline === null || salaryMin === 'invalid' || salaryMax === 'invalid') {
    return { errors };
  }
  return {
    input: {
      title: form.title.trim(),
      description: form.description.trim(),
      employmentType: form.employmentType,
      experienceLevel: form.experienceLevel,
      workMode: form.workMode,
      location: form.location.trim(),
      salaryMin,
      salaryMax,
      deadline,
      skills: chosen,
    },
  };
}
