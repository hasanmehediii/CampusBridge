import { Badge, type BadgeTone } from '../../../components/form';
import type { CompanyTestStatus, InvitationStatus } from './types';

const testTones: Record<CompanyTestStatus, BadgeTone> = { DRAFT: 'neutral', PUBLISHED: 'success', CLOSED: 'warning' };
const testLabels: Record<CompanyTestStatus, string> = { DRAFT: 'Draft', PUBLISHED: 'Published', CLOSED: 'Closed' };

export function TestStatusBadge({ status }: { status: CompanyTestStatus }) {
  return <Badge tone={testTones[status]}>{testLabels[status]}</Badge>;
}

const invitationTones: Record<InvitationStatus, BadgeTone> = {
  INVITED: 'info',
  STARTED: 'warning',
  SUBMITTED: 'warning',
  EXPIRED: 'danger',
  GRADED: 'success',
};
const invitationLabels: Record<InvitationStatus, string> = {
  INVITED: 'Invited',
  STARTED: 'In progress',
  SUBMITTED: 'Grading',
  EXPIRED: 'Expired',
  GRADED: 'Graded',
};

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  return <Badge tone={invitationTones[status]}>{invitationLabels[status]}</Badge>;
}
