import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { Badge } from '../../../components/form';
import { Page, PageHeader } from '../../../components/layout';
import { formatDateTime } from '../../../lib/format';
import { RequireApprovedOrg } from '../jobs/RequireApprovedOrg';
import { useCompanyTest, useCompanyTestResults } from './api';
import { InvitationStatusBadge } from './badges';
import type { CompanyResult } from './types';

/** `/recruiter/tests/:testId/results`: every invited candidate with their attempt and score. */
export function CompanyTestResultsPage() {
  return <RequireApprovedOrg>{(orgId) => <Results orgId={orgId} />}</RequireApprovedOrg>;
}

function Results({ orgId }: { orgId: string }) {
  const { testId = '' } = useParams();
  const test = useCompanyTest(orgId, testId);
  const results = useCompanyTestResults(orgId, testId);
  const graded = (results.data ?? []).filter((r) => r.outcome === 'PASSED' || r.outcome === 'FAILED');
  const passed = graded.filter((r) => r.outcome === 'PASSED').length;

  return (
    <Page wide>
      <PageHeader
        title={test.data ? `Results: ${test.data.title}` : 'Results'}
        description="Scores are final once graded. Decide on each application yourself; nothing is decided automatically."
        back={{ to: `/recruiter/tests/${testId}`, label: 'Test' }}
      />
      {results.isPending ? (
        <LoadingState label="Loading results…" />
      ) : results.isError ? (
        <ErrorState error={results.error} onRetry={() => void results.refetch()} />
      ) : results.data.length === 0 ? (
        <EmptyState title="Nobody has been invited yet">
          Invite candidates from an applicant's page under{' '}
          <Link to="/recruiter/jobs" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
            Jobs
          </Link>
          .
        </EmptyState>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
            {results.data.length} invited · {graded.length} graded · {passed} passed
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[48rem] text-sm">
              <caption className="sr-only">Invited candidates and their results</caption>
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Candidate</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Invited</th>
                  <th scope="col" className="px-4 py-3 font-medium">Start by</th>
                  <th scope="col" className="px-4 py-3 font-medium">Finished</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Score</th>
                </tr>
              </thead>
              <tbody>
                {results.data.map((r) => (
                  <tr key={r.invitationId} className="border-t border-slate-200 dark:border-slate-800">
                    <th scope="row" className="px-4 py-3 text-left font-medium">
                      {r.applicationId ? (
                        <Link
                          to={`/recruiter/applications/${r.applicationId}`}
                          className="hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600"
                        >
                          {r.studentName}
                        </Link>
                      ) : (
                        r.studentName
                      )}
                    </th>
                    <td className="px-4 py-3">
                      <InvitationStatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3">{formatDateTime(r.invitedAt)}</td>
                    <td className="px-4 py-3">{r.expiresAt ? formatDateTime(r.expiresAt) : '—'}</td>
                    <td className="px-4 py-3">
                      {r.endedAt ? (
                        <>
                          {formatDateTime(r.endedAt)}
                          {r.endedBy === 'EXPIRY' && (
                            <span className="block text-xs text-slate-500 dark:text-slate-400">Time ran out</span>
                          )}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Score result={r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Page>
  );
}

function Score({ result }: { result: CompanyResult }) {
  if (result.outcome !== 'PASSED' && result.outcome !== 'FAILED') {
    return <span className="text-slate-500 dark:text-slate-400">—</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      <span className="tabular-nums">
        {result.percent ?? 0}% ({result.earned ?? 0}/{result.possible ?? 0})
      </span>
      <Badge tone={result.outcome === 'PASSED' ? 'success' : 'neutral'}>
        {result.outcome === 'PASSED' ? `Passed (${result.passPercent}%)` : `Below ${result.passPercent}%`}
      </Badge>
    </span>
  );
}
