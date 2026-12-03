import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { Button, SelectField, TextField } from '../../../components/form';
import { Page, PageHeader, Pagination } from '../../../components/layout';
import { enumLabel } from '../../../lib/format';
import { useMe } from '../../auth/api';
import { useJobSearch, useSkillCatalog } from '../api';
import { JobCard } from '../components';
import { EMPTY_FILTERS, filterParams, JOB_PAGE_SIZE, parseFilters, type JobFilters } from '../filters';
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, WORK_MODES } from '../types';

export function JobSearchPage() {
  const [params, setParams] = useSearchParams();
  const filters = parseFilters(params);
  const isStudent = useMe().data?.role === 'STUDENT';
  const results = useJobSearch(filters, isStudent);

  function update(next: JobFilters) {
    setParams(filterParams(next));
  }

  return (
    <Page wide>
      <PageHeader
        title="Jobs"
        description={
          isStudent
            ? 'Match scores come from your verified skills. They are advice, not a gate: you can apply to any open job.'
            : 'Published jobs from approved organizations.'
        }
      />
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[18rem_1fr]">
        <FilterPanel key={params.toString()} filters={filters} isStudent={isStudent} onApply={update} />
        <div aria-live="polite">
          {results.isPending ? (
            <LoadingState label="Loading jobs…" />
          ) : results.isError ? (
            <ErrorState error={results.error} onRetry={() => void results.refetch()} />
          ) : results.data.total === 0 ? (
            <EmptyState title="No open jobs match these filters">
              {params.toString() ? 'Try removing a filter.' : 'Check back when organizations publish new vacancies.'}
            </EmptyState>
          ) : (
            <>
              <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
                {results.data.total} open {results.data.total === 1 ? 'job' : 'jobs'}
              </p>
              <ul className="space-y-3">
                {results.data.items.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </ul>
              <Pagination
                page={results.data.page}
                size={JOB_PAGE_SIZE}
                total={results.data.total}
                onChange={(page) => update({ ...filters, page })}
              />
            </>
          )}
        </div>
      </div>
    </Page>
  );
}

function FilterPanel({
  filters,
  isStudent,
  onApply,
}: {
  filters: JobFilters;
  isStudent: boolean;
  onApply: (filters: JobFilters) => void;
}) {
  const [draft, setDraft] = useState(filters);
  const skills = useSkillCatalog();

  function submit(event: FormEvent) {
    event.preventDefault();
    onApply({ ...draft, q: draft.q.trim(), location: draft.location.trim(), page: 0 });
  }

  return (
    <form role="search" aria-label="Job filters" onSubmit={submit} className="space-y-4 self-start rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <TextField label="Keywords" value={draft.q} maxLength={100} onChange={(e) => setDraft({ ...draft, q: e.target.value })} placeholder="Title, company or description" />
      <SelectField label="Skill" value={draft.skill} onChange={(e) => setDraft({ ...draft, skill: e.target.value })}>
        <option value="">Any skill</option>
        {skills.data?.map((s) => (
          <option key={s.id} value={s.slug}>
            {s.name}
          </option>
        ))}
      </SelectField>
      <TextField label="Location" value={draft.location} maxLength={100} onChange={(e) => setDraft({ ...draft, location: e.target.value })} placeholder="e.g. Dhaka" />
      <SelectField label="Job type" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as JobFilters['type'] })}>
        <option value="">Any type</option>
        {EMPLOYMENT_TYPES.map((t) => (
          <option key={t} value={t}>
            {enumLabel(t)}
          </option>
        ))}
      </SelectField>
      <SelectField label="Work mode" value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value as JobFilters['mode'] })}>
        <option value="">Any mode</option>
        {WORK_MODES.map((m) => (
          <option key={m} value={m}>
            {enumLabel(m)}
          </option>
        ))}
      </SelectField>
      <SelectField label="Experience" value={draft.level} onChange={(e) => setDraft({ ...draft, level: e.target.value as JobFilters['level'] })}>
        <option value="">Any level</option>
        {EXPERIENCE_LEVELS.map((l) => (
          <option key={l} value={l}>
            {enumLabel(l)}
          </option>
        ))}
      </SelectField>
      {isStudent && (
        <SelectField
          label="Minimum match"
          value={draft.minMatch === null ? '' : String(draft.minMatch)}
          onChange={(e) => setDraft({ ...draft, minMatch: e.target.value === '' ? null : Number(e.target.value) })}
        >
          <option value="">Any match</option>
          {[25, 50, 75, 100].map((n) => (
            <option key={n} value={n}>
              {n}% or more
            </option>
          ))}
        </SelectField>
      )}
      <SelectField label="Sort by" value={draft.sort} onChange={(e) => setDraft({ ...draft, sort: e.target.value as JobFilters['sort'] })}>
        <option value="RECENT">Newest</option>
        <option value="DEADLINE">Closing soon</option>
        {isStudent && <option value="MATCH">Best match</option>}
      </SelectField>
      <div className="flex gap-2">
        <Button type="submit">Search</Button>
        <Button variant="secondary" onClick={() => onApply(EMPTY_FILTERS)}>
          Clear
        </Button>
      </div>
    </form>
  );
}
