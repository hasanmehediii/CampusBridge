import { useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../../components/feedback';
import { Button, FormAlert, formError } from '../../../components/form';
import { Card, Page, PageHeader } from '../../../components/layout';
import { formatDate } from '../../../lib/format';
import { ApplicationStatusBadge, ApplicationTimeline, statusLabel } from '../../applications/status';
import { MatchBreakdown } from '../../jobs/components';
import { ApplicantTests } from '../tests/ApplicantTests';
import { applicantCvUrl, useChangeApplicationStatus, useOrgApplication } from './api';
import { RequireApprovedOrg } from './RequireApprovedOrg';
import type { ProfileForRecruiter, RecruiterApplication } from './types';

export function ApplicantPage() {
  return <RequireApprovedOrg>{(orgId) => <Applicant orgId={orgId} />}</RequireApprovedOrg>;
}

function Applicant({ orgId }: { orgId: string }) {
  const { applicationId = '' } = useParams();
  const application = useOrgApplication(orgId, applicationId);

  if (application.isPending) {
    return (
      <Page>
        <LoadingState label="Loading application…" />
      </Page>
    );
  }
  if (application.isError) {
    return (
      <Page>
        <PageHeader title="Application" back={{ to: '/recruiter/jobs', label: 'Jobs' }} />
        <ErrorState error={application.error} onRetry={() => void application.refetch()} />
      </Page>
    );
  }
  const data = application.data;
  return (
    <Page wide>
      <PageHeader
        back={{ to: `/recruiter/jobs/${data.jobId}`, label: data.jobTitle }}
        title={data.applicant.fullName}
        description={`Applied ${formatDate(data.appliedAt)} to ${data.jobTitle}`}
        actions={<ApplicationStatusBadge status={data.status} />}
      />
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold">Skill match</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Against the requirements at the time of applying, using the candidate's current verified platform evidence. Company test
              results and self-declared levels do not change the score.
            </p>
            <div className="mt-4">
              <MatchBreakdown match={data.match} showLearning={false} />
            </div>
          </Card>
          <Card>
            <h2 className="text-lg font-semibold">History</h2>
            <div className="mt-3 pl-2">
              <ApplicationTimeline events={data.events} viewer="recruiter" />
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <ApplicantTests key={data.id} orgId={orgId} application={data} />
          <Decision orgId={orgId} application={data} />
          <Profile applicant={data.applicant} cvUrl={applicantCvUrl(orgId, data.id)} />
        </div>
      </div>
    </Page>
  );
}

function Decision({ orgId, application }: { orgId: string; application: RecruiterApplication }) {
  const change = useChangeApplicationStatus(orgId, application.id);
  return (
    <Card>
      <h2 className="text-lg font-semibold">Decision</h2>
      {application.allowedStatuses.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">This application is final: {statusLabel(application.status).toLowerCase()}.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Your team decides. The match score is advice only. The candidate sees each change in their timeline.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {application.allowedStatuses.map((status) => (
              <Button
                key={status}
                variant={status === 'REJECTED' ? 'secondary' : 'primary'}
                busy={change.isPending && change.variables === status}
                disabled={change.isPending}
                onClick={() => change.mutate(status)}
              >
                {status === 'SHORTLISTED' ? 'Shortlist' : status === 'OFFERED' ? 'Make offer' : 'Reject'}
              </Button>
            ))}
          </div>
          <div className="mt-3">
            <FormAlert message={formError(change.error)} />
          </div>
        </>
      )}
    </Card>
  );
}

function Profile({ applicant, cvUrl }: { applicant: ProfileForRecruiter; cvUrl: string }) {
  const rows: [string, string | number | null][] = [
    ['Email', applicant.email],
    ['University', applicant.university],
    ['Degree', applicant.degree],
    ['Department', applicant.department],
    ['Semester', applicant.semester],
    ['Graduation year', applicant.graduationYear],
  ];
  return (
    <Card>
      <h2 className="text-lg font-semibold">Candidate</h2>
      <dl className="mt-3 space-y-2 text-sm">
        {rows
          .filter(([, value]) => value !== null && value !== '')
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
      </dl>
      {applicant.bio && <p className="mt-3 text-sm whitespace-pre-line text-slate-700 dark:text-slate-300">{applicant.bio}</p>}
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <a
          href={cvUrl}
          className="rounded-lg bg-indigo-600 px-3 py-2 font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Download submitted CV
        </a>
        {applicant.githubUrl && (
          <a href={applicant.githubUrl} target="_blank" rel="noopener noreferrer" className="py-2 font-medium text-indigo-700 hover:underline dark:text-indigo-300">
            GitHub
          </a>
        )}
        {applicant.portfolioUrl && (
          <a href={applicant.portfolioUrl} target="_blank" rel="noopener noreferrer" className="py-2 font-medium text-indigo-700 hover:underline dark:text-indigo-300">
            Portfolio
          </a>
        )}
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        Shared with your organization because this candidate applied. CGPA is never shared.
      </p>
    </Card>
  );
}
