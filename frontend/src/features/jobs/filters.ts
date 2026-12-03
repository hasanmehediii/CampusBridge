import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  WORK_MODES,
  type EmploymentType,
  type ExperienceLevel,
  type JobSort,
  type WorkMode,
} from './types';

/** Job search filters. They live in the page URL so searches can be shared and survive reloads. */
export interface JobFilters {
  q: string;
  skill: string;
  type: EmploymentType | '';
  mode: WorkMode | '';
  level: ExperienceLevel | '';
  location: string;
  minMatch: number | null;
  sort: JobSort;
  page: number;
}

export const EMPTY_FILTERS: JobFilters = {
  q: '',
  skill: '',
  type: '',
  mode: '',
  level: '',
  location: '',
  minMatch: null,
  sort: 'RECENT',
  page: 0,
};

export const JOB_PAGE_SIZE = 10;

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | '' {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : '';
}

/** Reads filters from the page URL, ignoring anything invalid. */
export function parseFilters(params: URLSearchParams): JobFilters {
  const minMatch = Number(params.get('minMatch'));
  const page = Number(params.get('page'));
  const sort = oneOf<JobSort>(params.get('sort'), ['RECENT', 'DEADLINE', 'MATCH']);
  return {
    q: params.get('q')?.trim() ?? '',
    skill: params.get('skill')?.trim() ?? '',
    type: oneOf(params.get('type'), EMPLOYMENT_TYPES),
    mode: oneOf(params.get('mode'), WORK_MODES),
    level: oneOf(params.get('level'), EXPERIENCE_LEVELS),
    location: params.get('location')?.trim() ?? '',
    minMatch: params.has('minMatch') && Number.isInteger(minMatch) && minMatch >= 0 && minMatch <= 100 ? minMatch : null,
    sort: sort || 'RECENT',
    page: Number.isInteger(page) && page > 0 ? page : 0,
  };
}

/** The non-default filters as URL parameters, for the page URL and the API query. */
export function filterParams(filters: JobFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of ['q', 'skill', 'type', 'mode', 'level', 'location'] as const) {
    if (filters[key]) {
      params.set(key, filters[key]);
    }
  }
  if (filters.minMatch !== null) {
    params.set('minMatch', String(filters.minMatch));
  }
  if (filters.sort !== 'RECENT') {
    params.set('sort', filters.sort);
  }
  if (filters.page > 0) {
    params.set('page', String(filters.page));
  }
  return params;
}

/** Query string for `GET /api/v1/jobs`. Match filters are only sent for students. */
export function jobSearchQuery(filters: JobFilters, isStudent: boolean): string {
  const params = filterParams(isStudent ? filters : { ...filters, minMatch: null, sort: filters.sort === 'MATCH' ? 'RECENT' : filters.sort });
  params.set('size', String(JOB_PAGE_SIZE));
  return params.toString();
}
