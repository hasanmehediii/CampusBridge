import type { LessonOutline, ModuleOutline, TrackSummary } from './types';

/** Whole-number completion percent; a track without lessons is 0%. */
export function percentComplete(completed: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round((Math.min(completed, total) / total) * 100);
}

/** Lessons in reading order: by module position, then lesson position. */
export function orderedLessons(modules: ModuleOutline[]): LessonOutline[] {
  return [...modules]
    .sort((a, b) => a.position - b.position)
    .flatMap((module) => [...module.lessons].sort((a, b) => a.position - b.position));
}

/** The lesson a student should open next: the first incomplete one, or the first lesson when all are done. */
export function lessonToContinue(modules: ModuleOutline[]): LessonOutline | undefined {
  const lessons = orderedLessons(modules);
  return lessons.find((lesson) => !lesson.completed) ?? lessons[0];
}

export function continueLabel(track: Pick<TrackSummary, 'lessonCount' | 'completedLessonCount'>): string {
  if (track.lessonCount > 0 && track.completedLessonCount >= track.lessonCount) {
    return 'Review track';
  }
  return track.completedLessonCount > 0 ? 'Continue track' : 'Start track';
}

/** Removes a leading `# Heading` that repeats the lesson title, since the page already shows it. */
export function stripLeadingTitle(markdown: string, title: string): string {
  const match = /^\s*#[ \t]+(.+?)[ \t]*#*[ \t]*(?:\r?\n|$)/.exec(markdown);
  if (match && match[1].trim().toLowerCase() === title.trim().toLowerCase()) {
    return markdown.slice(match[0].length).replace(/^\s*\n/, '');
  }
  return markdown;
}
