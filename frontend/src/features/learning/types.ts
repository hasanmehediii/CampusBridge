/** Learning DTOs from docs/openapi.yaml. */

export interface SkillRef {
  slug: string;
  name: string;
}

export interface TrackSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  skill: SkillRef;
  lessonCount: number;
  completedLessonCount: number;
}

export interface LessonOutline {
  id: string;
  slug: string;
  title: string;
  minutes: number;
  position: number;
  completed: boolean;
}

export interface ModuleOutline {
  id: string;
  title: string;
  position: number;
  lessons: LessonOutline[];
}

export interface TrackDetail extends TrackSummary {
  modules: ModuleOutline[];
}

export interface TitleRef {
  id: string;
  title: string;
}

export interface LessonDetail {
  id: string;
  slug: string;
  title: string;
  minutes: number;
  bodyMarkdown: string;
  completed: boolean;
  completedAt: string | null;
  track: TitleRef;
  module: TitleRef;
  previousLessonId: string | null;
  nextLessonId: string | null;
}

export interface LessonProgress {
  lessonId: string;
  completed: boolean;
  completedAt: string | null;
}
