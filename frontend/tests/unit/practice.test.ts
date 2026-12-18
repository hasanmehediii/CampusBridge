import { describe, expect, it } from 'vitest';
import { PRACTICE_PAGE_SIZE, practiceKeys, practiceListPath } from '../../src/features/practice/api';
import { learnText } from '../../src/features/learning/text';
import { optionForKey } from '../../src/hooks/useAnswerKeys';
import { normalizeOutput } from '../../src/features/practice/editor/code';
import { difficultyLabel, kindLabel, listContext, positionInPage } from '../../src/features/practice/labels';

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

describe('practice navigation helpers', () => {
  it('finds neighbours on the page', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(positionInPage(items, 'b')).toEqual({ index: 1, previousId: 'a', nextId: 'c' });
    expect(positionInPage(items, 'a')).toMatchObject({ previousId: null, nextId: 'b' });
    expect(positionInPage(items, 'c')).toMatchObject({ previousId: 'b', nextId: null });
    expect(positionInPage(items, 'x')).toEqual({ index: -1, previousId: null, nextId: null });
  });

  it('maps number keys to options', () => {
    expect(optionForKey('2', ['A', 'B', 'C'])).toBe('B');
    expect(optionForKey('4', ['A', 'B', 'C'])).toBeNull();
    expect(optionForKey('0', ['A'])).toBeNull();
    expect(optionForKey('Enter', ['A'])).toBeNull();
  });

  it('labels difficulty in Bangla', () => {
    expect(difficultyLabel('HARD', learnText('bn'))).toBe('কঠিন');
  });
});

describe('practice list context', () => {
  it('keeps skill and page in the question link', () => {
    expect(listContext(null, 0)).toBe('');
    expect(listContext('sql', 0)).toBe('?skill=sql');
    expect(listContext('sql', 2)).toBe('?skill=sql&page=2');
  });
});

describe('manual output comparison', () => {
  it('normalizes line endings and trailing whitespace', () => {
    expect(normalizeOutput('1 2 \t\r\n3\r\n\r\n')).toBe('1 2\n3');
    expect(normalizeOutput('a\rb\u001c\u3000')).toBe('a\nb');
    expect(normalizeOutput(' \r\n\t')).toBe('');
  });

  it('preserves indentation, internal blank lines and non-breaking spaces', () => {
    expect(normalizeOutput(' a\n\n b\u00a0\n')).toBe(' a\n\n b\u00a0');
  });
});
