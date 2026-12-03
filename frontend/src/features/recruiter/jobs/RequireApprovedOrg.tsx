import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../../components/feedback';
import { Page } from '../../../components/layout';
import { useMe } from '../../auth/api';

/**
 * Renders recruiter job pages only for a member of an approved organization; otherwise explains why not.
 * The API enforces the same rule.
 */
export function RequireApprovedOrg({ children }: { children: (orgId: string) => ReactNode }) {
  const membership = useMe().data?.organizations[0];
  if (!membership) {
    return (
      <Page>
        <EmptyState title="You are not a member of an organization" />
      </Page>
    );
  }
  if (membership.status !== 'APPROVED') {
    return (
      <Page>
        <EmptyState title="Jobs are available once your organization is approved">
          An administrator reviews new organizations.{' '}
          <Link to="/recruiter" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
            Check your organization status
          </Link>
        </EmptyState>
      </Page>
    );
  }
  return <>{children(membership.organizationId)}</>;
}
