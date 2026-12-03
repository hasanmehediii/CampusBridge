import { Badge, type BadgeTone } from '../../../components/form';
import type { JobStatus } from '../../jobs/types';

const STATUS_TONE: Record<JobStatus, BadgeTone> = { DRAFT: 'warning', PUBLISHED: 'success', CLOSED: 'neutral' };
const STATUS_LABEL: Record<JobStatus, string> = { DRAFT: 'Draft', PUBLISHED: 'Published', CLOSED: 'Closed' };

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}
