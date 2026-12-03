import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { apiGet, apiPatch } from '../../api/client';
import { shouldRetry } from '../../api/errors';
import { EmptyState, ErrorState, LoadingState } from '../../components/feedback';
import { Button, fieldError, FormAlert, formError, TextAreaField, TextField } from '../../components/form';
import { authKeys, useMe } from '../auth/api';
import { StatusBadge, type Organization } from './organization';

const STATUS_TEXT = {
  PENDING: 'An administrator is reviewing your organization. You can edit its details meanwhile.',
  APPROVED: 'Your organization is approved.',
  REJECTED: 'Your organization was not approved. Contact the CampusBridge administrators.',
  SUSPENDED: 'Your organization is suspended. Jobs and tests are unavailable until it is reinstated.',
} as const;

export function RecruiterHomePage() {
  const me = useMe();
  const membership = me.data?.organizations[0];

  if (!membership) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <EmptyState title="You are not a member of an organization" />
      </div>
    );
  }
  return <OrganizationPanel orgId={membership.organizationId} />;
}

function OrganizationPanel({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const org = useQuery({
    queryKey: ['recruiter', 'organization', orgId],
    queryFn: ({ signal }) => apiGet<Organization>(`/organizations/${encodeURIComponent(orgId)}`, signal),
    retry: shouldRetry,
  });

  if (org.isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <LoadingState label="Loading your organization…" />
      </div>
    );
  }
  if (org.isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ErrorState error={org.error} onRetry={() => void org.refetch()} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{org.data.name}</h1>
        <StatusBadge status={org.data.status} />
      </div>
      <p className="mt-2 text-slate-600 dark:text-slate-400">{STATUS_TEXT[org.data.status]}</p>
      <OrganizationForm
        key={org.data.id}
        org={org.data}
        onSaved={(saved) => {
          queryClient.setQueryData(['recruiter', 'organization', orgId], saved);
          void queryClient.invalidateQueries({ queryKey: authKeys.me });
        }}
      />
    </div>
  );
}

function OrganizationForm({ org, onSaved }: { org: Organization; onSaved: (org: Organization) => void }) {
  const [name, setName] = useState(org.name);
  const [website, setWebsite] = useState(org.website ?? '');
  const [description, setDescription] = useState(org.description ?? '');
  const save = useMutation({
    mutationFn: () =>
      apiPatch<Organization>(`/organizations/${encodeURIComponent(org.id)}`, {
        name,
        website: website.trim() || null,
        description: description.trim() || null,
      }),
    onSuccess: onSaved,
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4 rounded-xl border border-slate-200 p-5 dark:border-slate-800" noValidate>
      <h2 className="text-lg font-semibold">Organization details</h2>
      <FormAlert message={formError(save.error)} />
      <TextField label="Name" required value={name} onChange={(e) => setName(e.target.value)} error={fieldError(save.error, 'name')} />
      <TextField
        label="Website"
        type="url"
        placeholder="https://"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        error={fieldError(save.error, 'website')}
      />
      <TextAreaField
        label="Description"
        rows={4}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        error={fieldError(save.error, 'description')}
      />
      <div className="flex items-center gap-3">
        <Button type="submit" busy={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save'}
        </Button>
        {save.isSuccess && (
          <span role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
            Saved
          </span>
        )}
      </div>
    </form>
  );
}
