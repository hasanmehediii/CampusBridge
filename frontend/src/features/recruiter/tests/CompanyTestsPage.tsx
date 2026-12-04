import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { Page, PageHeader } from '../../../components/layout';
import { formatDate } from '../../../lib/format';
import { RequireApprovedOrg } from '../jobs/RequireApprovedOrg';
import { useCompanyTests } from './api';
import { TestStatusBadge } from './badges';

const newTestLinkClass =
  'rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

/** `/recruiter/tests`: the organization's company tests. */
export function CompanyTestsPage() {
  return <RequireApprovedOrg>{(orgId) => <TestsList orgId={orgId} />}</RequireApprovedOrg>;
}

function TestsList({ orgId }: { orgId: string }) {
  const tests = useCompanyTests(orgId);
  return (
    <Page wide>
      <PageHeader
        title="Company tests"
        description="Timed multiple-choice tests for your applicants. Results stay private to your organization and the candidate, and never change a student's verified skills."
        actions={
          <Link to="/recruiter/tests/new" className={newTestLinkClass}>
            New test
          </Link>
        }
      />
      {tests.isPending ? (
        <LoadingState label="Loading tests…" />
      ) : tests.isError ? (
        <ErrorState error={tests.error} onRetry={() => void tests.refetch()} />
      ) : tests.data.length === 0 ? (
        <EmptyState title="No tests yet">
          <Link to="/recruiter/tests/new" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
            Create your first test
          </Link>
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[44rem] text-sm">
            <caption className="sr-only">Your organization's company tests</caption>
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Title</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Questions</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Invited</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Graded</th>
                <th scope="col" className="px-4 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {tests.data.map((test) => (
                <tr key={test.id} className="border-t border-slate-200 dark:border-slate-800">
                  <th scope="row" className="px-4 py-3 text-left font-medium">
                    <Link
                      to={`/recruiter/tests/${test.id}`}
                      className="hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600"
                    >
                      {test.title}
                    </Link>
                    <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">
                      {test.skill.name} · {Math.round(test.durationSeconds / 60)} min · pass {test.passPercent}%
                    </span>
                  </th>
                  <td className="px-4 py-3">
                    <TestStatusBadge status={test.status} />
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{test.questionCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{test.invitedCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {test.status === 'DRAFT' ? (
                      test.gradedCount
                    ) : (
                      <Link
                        to={`/recruiter/tests/${test.id}/results`}
                        className="font-medium text-indigo-700 hover:underline dark:text-indigo-300"
                        aria-label={`${test.gradedCount} graded, see results of ${test.title}`}
                      >
                        {test.gradedCount}
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-3">{formatDate(test.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  );
}
