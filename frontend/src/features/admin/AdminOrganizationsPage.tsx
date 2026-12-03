import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiGet, apiPatch, type Page } from '../../api/client';
import { describeError, shouldRetry } from '../../api/errors';
import { EmptyState, ErrorState, LoadingState } from '../../components/feedback';
import { Badge, Button } from '../../components/form';
import type { OrganizationStatus } from '../auth/types';
import { StatusBadge, type Organization } from '../recruiter/organization';

const PAGE_SIZE = 20;
const FILTERS: OrganizationStatus[] = ['PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED'];

/** Allowed admin moves; the server enforces the same table and answers 409 otherwise. */
const ACTIONS: Record<OrganizationStatus, { to: OrganizationStatus; label: string; variant: 'primary' | 'secondary' | 'danger' }[]> = {
  PENDING: [
    { to: 'APPROVED', label: 'Approve', variant: 'primary' },
    { to: 'REJECTED', label: 'Reject', variant: 'danger' },
  ],
  APPROVED: [{ to: 'SUSPENDED', label: 'Suspend', variant: 'danger' }],
  SUSPENDED: [{ to: 'APPROVED', label: 'Reinstate', variant: 'primary' }],
  REJECTED: [{ to: 'APPROVED', label: 'Approve', variant: 'secondary' }],
};

const adminKeys = {
  organizations: (status: OrganizationStatus, page: number) => ['admin', 'organizations', status, page] as const,
};

export function AdminOrganizationsPage() {
  const [status, setStatus] = useState<OrganizationStatus>('PENDING');
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();

  const list = useQuery({
    queryKey: adminKeys.organizations(status, page),
    queryFn: ({ signal }) =>
      apiGet<Page<Organization>>(`/admin/organizations?status=${status}&page=${page}&size=${PAGE_SIZE}`, signal),
    retry: shouldRetry,
    placeholderData: keepPreviousData,
  });

  const change = useMutation({
    mutationFn: ({ id, to }: { id: string; to: OrganizationStatus }) =>
      apiPatch<Organization>(`/admin/organizations/${encodeURIComponent(id)}/status`, { status: to }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin', 'organizations'] }),
  });

  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.total / PAGE_SIZE)) : 1;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Organizations</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Approve organizations before their recruiters can publish jobs or tests. Every change is audited.
      </p>

      <div role="tablist" aria-label="Status" className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((value) => (
          <button
            key={value}
            role="tab"
            type="button"
            aria-selected={status === value}
            onClick={() => {
              setStatus(value);
              setPage(0);
            }}
            className={`rounded-full px-3 py-1 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-600 ${
              status === value
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {value.charAt(0) + value.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {change.isError && (
        <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">
          {describeError(change.error)}
        </p>
      )}

      <div className="mt-6">
        {list.isPending ? (
          <LoadingState label="Loading organizations…" />
        ) : list.isError ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : list.data.items.length === 0 ? (
          <EmptyState title={`No ${status.toLowerCase()} organizations`} />
        ) : (
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {list.data.items.map((org) => (
              <li key={org.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{org.name}</p>
                    <StatusBadge status={org.status} />
                  </div>
                  {org.website && (
                    <a
                      href={org.website}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="text-sm break-all text-indigo-700 hover:underline dark:text-indigo-300"
                    >
                      {org.website}
                    </a>
                  )}
                  {org.description && (
                    <p className="mt-1 text-sm whitespace-pre-line text-slate-600 dark:text-slate-400">{org.description}</p>
                  )}
                  <p className="mt-1 text-xs text-slate-500">Registered {new Date(org.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {ACTIONS[org.status].map((action) => (
                    <Button
                      key={action.to}
                      variant={action.variant}
                      busy={change.isPending && change.variables.id === org.id}
                      onClick={() => change.mutate({ id: org.id, to: action.to })}
                      aria-label={`${action.label} ${org.name}`}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {list.data && list.data.total > PAGE_SIZE && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
          <Button variant="secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Badge>{`Page ${page + 1} of ${totalPages}`}</Badge>
          <Button variant="secondary" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </nav>
      )}
    </div>
  );
}
