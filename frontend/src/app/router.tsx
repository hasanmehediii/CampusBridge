import { createBrowserRouter } from 'react-router-dom';
import { LearnPage } from '../features/learning/pages/LearnPage';
import { TrackPage } from '../features/learning/pages/TrackPage';
import { AppLayout, NotFoundPage } from './AppLayout';
import { HomePage } from './HomePage';

export const router = createBrowserRouter([
  {
    Component: AppLayout,
    children: [
      { path: '/', Component: HomePage },
      { path: '/learn', Component: LearnPage },
      { path: '/learn/tracks/:trackId', Component: TrackPage },
      {
        // Lazy so the Markdown renderer loads only when a lesson is opened.
        path: '/learn/lessons/:lessonId',
        lazy: () => import('../features/learning/pages/LessonPage').then((m) => ({ Component: m.LessonPage })),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]);
