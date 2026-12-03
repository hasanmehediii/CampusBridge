import { describe, expect, it } from 'vitest';
import { describeEvent, statusLabel } from '../../src/features/applications/status';
import { levelName, matchTone } from '../../src/features/jobs/components';
import { EMPTY_FILTERS, filterParams, jobSearchQuery, parseFilters } from '../../src/features/jobs/filters';
import { emptyJobForm, formToInput, type JobFormState } from '../../src/features/recruiter/jobs/jobForm';
import { daysUntil, deadlineLabel, enumLabel, formatSalary, fromLocalInputValue, toLocalInputValue } from '../../src/lib/format';

describe('job search filters', () => {
  it('round-trips filters through the URL and drops defaults', () => {
    const filters = { ...EMPTY_FILTERS, q: 'backend', skill: 'sql', type: 'INTERNSHIP' as const, minMatch: 50, sort: 'MATCH' as const, page: 2 };
    const params = filterParams(filters);
    expect(params.toString()).toBe('q=backend&skill=sql&type=INTERNSHIP&minMatch=50&sort=MATCH&page=2');
    expect(parseFilters(params)).toEqual(filters);
    expect(filterParams(EMPTY_FILTERS).toString()).toBe('');
  });

  it('ignores invalid URL values instead of sending them to the API', () => {
    const parsed = parseFilters(new URLSearchParams('type=BOGUS&mode=REMOTE&minMatch=150&page=-3&sort=WHATEVER'));
    expect(parsed).toEqual({ ...EMPTY_FILTERS, mode: 'REMOTE' });
  });

  it('never sends match filters for non-students', () => {
    const filters = { ...EMPTY_FILTERS, minMatch: 75, sort: 'MATCH' as const };
    expect(jobSearchQuery(filters, true)).toBe('minMatch=75&sort=MATCH&size=10');
    expect(jobSearchQuery(filters, false)).toBe('size=10');
  });
});

describe('formatting', () => {
  it('formats BDT salary ranges', () => {
    expect(formatSalary(30000, 45000)).toBe('BDT 30,000–45,000 / month');
    expect(formatSalary(30000, null)).toBe('From BDT 30,000 / month');
    expect(formatSalary(null, 20000)).toBe('Up to BDT 20,000 / month');
    expect(formatSalary(null, null)).toBeNull();
  });

  it('labels deadlines relative to now', () => {
    const now = new Date('2026-12-03T00:00:00Z');
    expect(daysUntil('2026-12-13T00:00:00Z', now)).toBe(10);
    expect(deadlineLabel('2026-12-13T00:00:00Z', now)).toBe('Closes in 10 days');
    expect(deadlineLabel('2026-12-03T12:00:00Z', now)).toBe('Closes within a day');
    expect(deadlineLabel('2026-12-02T00:00:00Z', now)).toBe('Deadline passed');
  });

  it('converts between datetime-local values and UTC instants', () => {
    const iso = '2026-12-31T17:59:00.000Z';
    expect(fromLocalInputValue(toLocalInputValue(iso))).toBe(iso);
    expect(fromLocalInputValue('')).toBeNull();
    expect(fromLocalInputValue('not a date')).toBeNull();
  });

  it('turns enum values into labels', () => {
    expect(enumLabel('FULL_TIME')).toBe('Full time');
    expect(enumLabel('REMOTE')).toBe('Remote');
  });
});

describe('job editor form', () => {
  const valid: JobFormState = {
    ...emptyJobForm(new Date('2026-12-03T00:00:00Z')),
    title: '  Junior Backend Engineer ',
    description: 'Build APIs',
    location: 'Dhaka',
    salaryMin: '30000',
    salaryMax: '',
    skills: [
      { skillId: 's1', required: true, minLevel: 2 },
      { skillId: '', required: false, minLevel: 1 },
    ],
  };

  it('builds the API request, trimming text and dropping empty skill rows', () => {
    const result = formToInput(valid);
    expect('input' in result).toBe(true);
    if ('input' in result) {
      expect(result.input.title).toBe('Junior Backend Engineer');
      expect(result.input.salaryMin).toBe(30000);
      expect(result.input.salaryMax).toBeNull();
      expect(result.input.skills).toEqual([{ skillId: 's1', required: true, minLevel: 2 }]);
      expect(result.input.deadline).toMatch(/Z$/);
    }
  });

  it('reports input that cannot be sent', () => {
    const result = formToInput({
      ...valid,
      salaryMin: '12.5',
      deadline: '',
      skills: [
        { skillId: 's1', required: true, minLevel: 1 },
        { skillId: 's1', required: false, minLevel: 2 },
      ],
    });
    expect(result).toEqual({
      errors: { deadline: 'Choose a date and time', salaryMin: 'Use a whole number of BDT', skills: 'Each skill can be listed once' },
    });
  });
});

describe('match and status display', () => {
  it('bands match scores and names levels', () => {
    expect(matchTone(70)).toBe('success');
    expect(matchTone(40)).toBe('warning');
    expect(matchTone(39)).toBe('neutral');
    expect(levelName(0)).toBe('None');
    expect(levelName(2)).toBe('Intermediate');
  });

  it('describes timeline events for each viewer without naming recruiters', () => {
    const applied = { fromStatus: null, toStatus: 'APPLIED' as const, actor: 'APPLICANT' as const, createdAt: '2026-12-03T00:00:00Z' };
    const shortlisted = { fromStatus: 'APPLIED' as const, toStatus: 'SHORTLISTED' as const, actor: 'ORGANIZATION' as const, createdAt: '2026-12-04T00:00:00Z' };
    const withdrawn = { fromStatus: 'SHORTLISTED' as const, toStatus: 'WITHDRAWN' as const, actor: 'APPLICANT' as const, createdAt: '2026-12-05T00:00:00Z' };
    expect(describeEvent(applied, 'student')).toBe('You applied.');
    expect(describeEvent(shortlisted, 'student')).toBe('The organization changed the status to shortlisted.');
    expect(describeEvent(shortlisted, 'recruiter')).toBe('Your organization changed the status to shortlisted.');
    expect(describeEvent(withdrawn, 'recruiter')).toBe('The candidate withdrew the application.');
    expect(statusLabel('REJECTED')).toBe('Not selected');
  });
});
