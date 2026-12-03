import { Badge } from '../../components/form';
import type { OrganizationStatus } from '../auth/types';

/** `OrganizationResponse` from the API. */
export interface Organization {
  id: string;
  name: string;
  website: string | null;
  description: string | null;
  status: OrganizationStatus;
  createdAt: string;
  approvedAt: string | null;
}

const tones = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  SUSPENDED: 'danger',
} as const;

export function StatusBadge({ status }: { status: OrganizationStatus }) {
  return <Badge tone={tones[status]}>{status.charAt(0) + status.slice(1).toLowerCase()}</Badge>;
}
