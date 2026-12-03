import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { apiGet, apiPatch } from '../../api/client';
import { shouldRetry } from '../../api/errors';
import { EmptyState, ErrorState, LoadingState } from '../../components/feedback';
import { Button, fieldError, FormAlert, formError, TextAreaField, TextField } from '../../components/form';
import { useLanguage } from '../../lib/i18n';
import { cleanWebInput, stripHttpsPrefix, toHttpsUrl } from '../../lib/urls';
import { authKeys, useMe } from '../auth/api';
import { StatusBadge, type Organization } from './organization';

export function RecruiterHomePage() {
  const me = useMe();
  const { t } = useLanguage();
  const membership = me.data?.organizations[0];

  if (!membership) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <EmptyState title={t.recruiter.noOrgTitle} />
      </div>
    );
  }
  return <OrganizationPanel orgId={membership.organizationId} />;
}

function OrganizationPanel({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const org = useQuery({
    queryKey: ['recruiter', 'organization', orgId],
    queryFn: ({ signal }) => apiGet<Organization>(`/organizations/${encodeURIComponent(orgId)}`, signal),
    retry: shouldRetry,
  });

  if (org.isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <LoadingState label={t.recruiter.loadingOrg} />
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
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
          {org.data.name}
        </h1>
        <StatusBadge status={org.data.status} />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {t.recruiter.statusText[org.data.status]}
      </p>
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
  const { lang, t } = useLanguage();
  const [name, setName] = useState(org.name);
  const [website, setWebsite] = useState(stripHttpsPrefix(org.website));
  const [description, setDescription] = useState(org.description ?? '');
  const save = useMutation({
    mutationFn: () =>
      apiPatch<Organization>(`/organizations/${encodeURIComponent(org.id)}`, {
        name,
        website: toHttpsUrl(website),
        description: description.trim() || null,
      }),
    onSuccess: onSaved,
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  return (
    <form
      onSubmit={submit}
      className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      noValidate
    >
      <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{t.recruiter.detailsHeading}</h2>
      <FormAlert message={formError(save.error, lang)} />
      <TextField
        label={t.recruiter.nameLabel}
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fieldError(save.error, 'name')}
      />
      <TextField
        label={t.recruiter.websiteLabel}
        type="text"
        inputMode="url"
        prefix="https://"
        placeholder="company.example.com"
        value={website}
        onChange={(e) => setWebsite(cleanWebInput(e.target.value))}
        error={fieldError(save.error, 'website')}
      />
      <TextAreaField
        label={t.recruiter.descriptionLabel}
        rows={4}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        error={fieldError(save.error, 'description')}
      />
      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" busy={save.isPending}>
          {save.isPending ? t.common.saving : t.common.save}
        </Button>
        {save.isSuccess && (
          <span role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            {t.common.saved}
          </span>
        )}
      </div>
    </form>
  );
}
