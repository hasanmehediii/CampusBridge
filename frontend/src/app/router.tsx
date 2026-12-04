import { createBrowserRouter } from 'react-router-dom';
import { AdminOrganizationsPage } from '../features/admin/AdminOrganizationsPage';
import { MyApplicationsPage } from '../features/applications/pages/MyApplicationsPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { RequireRole } from '../features/auth/RequireRole';
import { StudentDashboardPage } from '../features/dashboard/StudentDashboardPage';
import { JobDetailPage } from '../features/jobs/pages/JobDetailPage';
import { JobSearchPage } from '../features/jobs/pages/JobSearchPage';
import { LearnPage } from '../features/learning/pages/LearnPage';
import { TrackPage } from '../features/learning/pages/TrackPage';
import { SkillsPage } from '../features/assessments/pages/SkillsPage';
import { PracticePage } from '../features/practice/pages/PracticePage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { ApplicantPage } from '../features/recruiter/jobs/ApplicantPage';
import { EditJobPage, NewJobPage } from '../features/recruiter/jobs/JobEditorPage';
import { RecruiterJobDetailPage } from '../features/recruiter/jobs/RecruiterJobDetailPage';
import { RecruiterJobsPage } from '../features/recruiter/jobs/RecruiterJobsPage';
import { RecruiterHomePage } from '../features/recruiter/RecruiterHomePage';
import { CompanyTestPage, NewCompanyTestPage } from '../features/recruiter/tests/CompanyTestEditorPage';
import { CompanyTestResultsPage } from '../features/recruiter/tests/CompanyTestResultsPage';
import { CompanyTestsPage } from '../features/recruiter/tests/CompanyTestsPage';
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
          { path: '/dashboard', Component: StudentDashboardPage },
          { path: '/jobs', Component: JobSearchPage },
          { path: '/jobs/:jobId', Component: JobDetailPage },
          { path: '/applications', Component: MyApplicationsPage },
          { path: '/practice', Component: PracticePage },
          { path: '/skills', Component: SkillsPage },
          {
            // Lazy so the Markdown renderer loads only when a test is opened.
            path: '/tests/attempts/:attemptId',
            lazy: () => import('../features/assessments/pages/AttemptPage').then((m) => ({ Component: m.AttemptPage })),
          },
          {
            path: '/tests/attempts/:attemptId/result',
            lazy: () =>
              import('../features/assessments/pages/AttemptResultPage').then((m) => ({
                Component: m.AttemptResultPage,
              })),
          },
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
        children: [
          { path: '/recruiter', Component: RecruiterHomePage },
          { path: '/recruiter/jobs', Component: RecruiterJobsPage },
          { path: '/recruiter/jobs/new', Component: NewJobPage },
          { path: '/recruiter/jobs/:jobId', Component: RecruiterJobDetailPage },
          { path: '/recruiter/jobs/:jobId/edit', Component: EditJobPage },
          { path: '/recruiter/applications/:applicationId', Component: ApplicantPage },
          { path: '/recruiter/tests', Component: CompanyTestsPage },
          { path: '/recruiter/tests/new', Component: NewCompanyTestPage },
          { path: '/recruiter/tests/:testId', Component: CompanyTestPage },
          { path: '/recruiter/tests/:testId/results', Component: CompanyTestResultsPage },
        ],
      },
      {
        element: <RequireRole roles={['ADMIN']} />,
        children: [{ path: '/admin/organizations', Component: AdminOrganizationsPage }],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]);
