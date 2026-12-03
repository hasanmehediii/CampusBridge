/** Lessons that have an interactive lab, by lesson slug. The lab components load lazily from LessonLab. */
export const LAB_LESSON_SLUGS = [
  'complexity-and-binary-search',
  'stacks-queues-bfs',
  'processes-threads-scheduling',
  'layers-and-addressing',
  'tcp-udp-dns',
  'select-where-order-by',
] as const;

export type LabLessonSlug = (typeof LAB_LESSON_SLUGS)[number];

export function hasLab(slug: string): slug is LabLessonSlug {
  return (LAB_LESSON_SLUGS as readonly string[]).includes(slug);
}
