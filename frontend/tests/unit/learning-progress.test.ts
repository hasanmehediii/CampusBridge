import { describe, expect, it } from 'vitest';
import {
  continueLabel,
  lessonToContinue,
  orderedLessons,
  percentComplete,
  stripLeadingTitle,
} from '../../src/features/learning/progress';
import type { LessonOutline, ModuleOutline } from '../../src/features/learning/types';

function lesson(id: string, position: number, completed = false): LessonOutline {
  return { id, slug: id, title: id, minutes: 10, position, completed };
}

function module(id: string, position: number, lessons: LessonOutline[]): ModuleOutline {
  return { id, title: id, position, lessons };
}

describe('percentComplete', () => {
  it('rounds to a whole percent and handles empty tracks', () => {
    expect(percentComplete(1, 3)).toBe(33);
    expect(percentComplete(2, 3)).toBe(67);
    expect(percentComplete(6, 6)).toBe(100);
    expect(percentComplete(0, 0)).toBe(0);
    expect(percentComplete(7, 6)).toBe(100);
  });
});

describe('lesson order', () => {
  const modules = [
    module('m2', 2, [lesson('c', 1, false)]),
    module('m1', 1, [lesson('b', 2, false), lesson('a', 1, true)]),
  ];

  it('orders by module position, then lesson position', () => {
    expect(orderedLessons(modules).map((l) => l.id)).toEqual(['a', 'b', 'c']);
  });

  it('continues at the first incomplete lesson', () => {
    expect(lessonToContinue(modules)?.id).toBe('b');
  });

  it('returns to the first lesson when everything is complete, and nothing for an empty track', () => {
    const done = [module('m1', 1, [lesson('a', 1, true), lesson('b', 2, true)])];
    expect(lessonToContinue(done)?.id).toBe('a');
    expect(lessonToContinue([])).toBeUndefined();
  });
});

describe('continueLabel', () => {
  it('matches the student progress', () => {
    expect(continueLabel({ lessonCount: 4, completedLessonCount: 0 })).toBe('Start track');
    expect(continueLabel({ lessonCount: 4, completedLessonCount: 2 })).toBe('Continue track');
    expect(continueLabel({ lessonCount: 4, completedLessonCount: 4 })).toBe('Review track');
    expect(continueLabel({ lessonCount: 0, completedLessonCount: 0 })).toBe('Start track');
  });
});

describe('stripLeadingTitle', () => {
  it('removes a leading heading that repeats the title', () => {
    expect(stripLeadingTitle('# Functions and debugging\n\nIntro text', 'Functions and debugging')).toBe('Intro text');
    expect(stripLeadingTitle('\n#  joins  \r\n\r\nBody', 'Joins')).toBe('Body');
  });

  it('keeps other headings and content unchanged', () => {
    expect(stripLeadingTitle('# Something else\n\nBody', 'Joins')).toBe('# Something else\n\nBody');
    expect(stripLeadingTitle('## Joins\nBody', 'Joins')).toBe('## Joins\nBody');
    expect(stripLeadingTitle('Body only', 'Joins')).toBe('Body only');
  });
});
