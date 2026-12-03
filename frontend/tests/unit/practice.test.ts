import { describe, expect, it } from 'vitest';
import { PRACTICE_PAGE_SIZE, practiceKeys, practiceListPath } from '../../src/features/practice/api';
import { difficultyLabel, kindLabel } from '../../src/features/practice/labels';

describe('practice API paths', () => {
  it('adds the skill filter only when one is selected', () => {
    expect(practiceListPath(null, 0)).toBe(`/practice/questions?page=0&size=${PRACTICE_PAGE_SIZE}`);
    expect(practiceListPath('sql', 2)).toBe(`/practice/questions?page=2&size=${PRACTICE_PAGE_SIZE}&skill=sql`);
    expect(practiceListPath('a&b', 0)).toContain('skill=a%26b');
  });

  it('keys lists by skill and page', () => {
    expect(practiceKeys.list(null, 0)).toEqual(['practice', 'list', 'all', 0]);
    expect(practiceKeys.list('dsa', 1)).not.toEqual(practiceKeys.list('dsa', 0));
  });
});

describe('practice labels', () => {
  it('formats difficulty and kind', () => {
    expect(difficultyLabel('MEDIUM')).toBe('Medium');
    expect(kindLabel('MCQ')).toBe('Multiple choice');
    expect(kindLabel('CODING')).toBe('Coding');
  });
});
