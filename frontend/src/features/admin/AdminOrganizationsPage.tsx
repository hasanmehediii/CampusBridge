import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiGet, apiPatch, type Page } from '../../api/client';
import { describeError, shouldRetry } from '../../api/errors';
import { EmptyState, ErrorState, LoadingState } from '../../components/feedback';
import { Badge, Button } from '../../components/form';
import { formatTemplate, useLanguage } from '../../lib/i18n';
import type { OrganizationStatus } from '../auth/types';
import { StatusBadge, type Organization } from '../recruiter/organization';

const PAGE_SIZE = 20;
const FILTERS: OrganizationStatus[] = ['PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED'];

/** Allowed admin moves; the server enforces the same table and answers 409 otherwise. */
const ACTIONS: Record<
  OrganizationStatus,
  { to: OrganizationStatus; labelKey: 'Approve' | 'Reject' | 'Suspend' | 'Reinstate'; variant: 'primary' | 'secondary' | 'danger' }[]
> = {
  PENDING: [
    { to: 'APPROVED', labelKey: 'Approve', variant: 'primary' },
    { to: 'REJECTED', labelKey: 'Reject', variant: 'danger' },
  ],
  APPROVED: [{ to: 'SUSPENDED', labelKey: 'Suspend', variant: 'danger' }],
  SUSPENDED: [{ to: 'APPROVED', labelKey: 'Reinstate', variant: 'primary' }],
  REJECTED: [{ to: 'APPROVED', labelKey: 'Approve', variant: 'secondary' }],
};

const adminKeys = {
  organizations: (status: OrganizationStatus, page: number) => ['admin', 'organizations', status, page] as const,
};

export function AdminOrganizationsPage() {
  const [status, setStatus] = useState<OrganizationStatus>('PENDING');
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();
  const { lang, t } = useLanguage();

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
      <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">{t.admin.title}</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{t.admin.subtitle}</p>

      <div role="tablist" aria-label={t.admin.statusTabLabel} className="mt-6 flex flex-wrap gap-2">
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
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-indigo-600 ${
              status === value
                ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {t.common.orgStatuses[value]}
          </button>
        ))}
      </div>

      {change.isError && (
        <p role="alert" className="mt-4 text-sm font-medium text-red-700 dark:text-red-300">
          {describeError(change.error, lang)}
        </p>
      )}

      <div className="mt-6">
        {list.isPending ? (
          <LoadingState label={t.admin.loadingOrgs} />
        ) : list.isError ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : list.data.items.length === 0 ? (
          <EmptyState
            title={`${t.admin.emptyPrefix} ${t.common.orgStatuses[status].toLowerCase()} ${t.admin.emptySuffix}`}
          />
        ) : (
          <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {list.data.items.map((org) => (
              <li key={org.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-950 dark:text-white">{org.name}</p>
                    <StatusBadge status={org.status} />
                  </div>
                  {org.website && (
                    <a
                      href={org.website}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="mt-1 inline-block text-sm break-all text-indigo-700 hover:underline dark:text-indigo-300"
                    >
                      {org.website}
                    </a>
                  )}
                  {org.description && (
                    <p className="mt-1.5 text-sm whitespace-pre-line text-slate-600 dark:text-slate-400">
                      {org.description}
                    </p>
                  )}
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {t.admin.registeredPrefix} {new Date(org.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {ACTIONS[org.status].map((action) => {
                    const actionLabel = t.admin.actions[action.labelKey];
                    return (
                      <Button
                        key={action.to}
                        variant={action.variant}
                        busy={change.isPending && change.variables.id === org.id}
                        onClick={() => change.mutate({ id: org.id, to: action.to })}
                        aria-label={`${actionLabel} ${org.name}`}
                      >
                        {actionLabel}
                      </Button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {list.data && list.data.total > PAGE_SIZE && (
        <nav aria-label={t.admin.paginationLabel} className="mt-4 flex items-center justify-between text-sm">
          <Button variant="secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            {t.common.previous}
          </Button>
          <Badge>{formatTemplate(t.admin.pageBadge, { page: page + 1, total: totalPages })}</Badge>
          <Button variant="secondary" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
            {t.common.next}
          </Button>
        </nav>
      )}
    </div>
  );
}
