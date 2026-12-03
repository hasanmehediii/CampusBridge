import { createBrowserRouter } from 'react-router-dom';
import { AdminOrganizationsPage } from '../features/admin/AdminOrganizationsPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { RequireRole } from '../features/auth/RequireRole';
import { LearnPage } from '../features/learning/pages/LearnPage';
import { TrackPage } from '../features/learning/pages/TrackPage';
import { PracticePage } from '../features/practice/pages/PracticePage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { RecruiterHomePage } from '../features/recruiter/RecruiterHomePage';
import { AppLayout, NotFoundPage } from './AppLayout';
import { HomePage } from './HomePage';

export const router = createBrowserRouter([
  {
    Component: AppLayout,
    children: [
      { path: '/', Component: HomePage },
      {
        path: '/docs',
        lazy: () => import('./DocsPage').then((m) => ({ Component: m.DocsPage })),
      },
      { path: '/login', Component: LoginPage },
      { path: '/register', Component: RegisterPage },
      {
        element: <RequireRole roles={['STUDENT', 'RECRUITER', 'ADMIN']} />,
        children: [
          { path: '/learn', Component: LearnPage },
          { path: '/learn/tracks/:trackId', Component: TrackPage },
          {
            // Lazy so the Markdown renderer loads only when a lesson is opened.
            path: '/learn/lessons/:lessonId',
            lazy: () => import('../features/learning/pages/LessonPage').then((m) => ({ Component: m.LessonPage })),
          },
        ],
      },
      {
        element: <RequireRole roles={['STUDENT']} />,
        children: [
          { path: '/profile', Component: ProfilePage },
          { path: '/practice', Component: PracticePage },
          {
            // Lazy so the Markdown renderer loads only when a question is opened.
            path: '/practice/:questionId',
            lazy: () =>
              import('../features/practice/pages/PracticeQuestionPage').then((m) => ({
                Component: m.PracticeQuestionPage,
              })),
          },
        ],
      },
      {
        element: <RequireRole roles={['RECRUITER']} />,
        children: [{ path: '/recruiter', Component: RecruiterHomePage }],
      },
      {
        element: <RequireRole roles={['ADMIN']} />,
        children: [{ path: '/admin/organizations', Component: AdminOrganizationsPage }],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]);
