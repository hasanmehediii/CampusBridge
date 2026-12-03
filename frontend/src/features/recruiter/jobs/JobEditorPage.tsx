import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../../components/feedback';
import { Button, fieldError, FormAlert, formError, SelectField, TextAreaField, TextField } from '../../../components/form';
import { Card, Page, PageHeader } from '../../../components/layout';
import { enumLabel } from '../../../lib/format';
import { useSkillCatalog } from '../../jobs/api';
import { levelName } from '../../jobs/components';
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, WORK_MODES, type Skill } from '../../jobs/types';
import { useOrgJob, useSaveJob } from './api';
import { emptyJobForm, formToInput, jobToForm, MAX_JOB_SKILLS, type JobFormState } from './jobForm';
import { RequireApprovedOrg } from './RequireApprovedOrg';

export function NewJobPage() {
  return (
    <RequireApprovedOrg>
      {(orgId) => (
        <Page>
          <PageHeader title="New job" description="Saved as a draft. Students see it after you publish it." back={{ to: '/recruiter/jobs', label: 'Jobs' }} />
          <JobForm orgId={orgId} initial={emptyJobForm()} />
        </Page>
      )}
    </RequireApprovedOrg>
  );
}

export function EditJobPage() {
  return <RequireApprovedOrg>{(orgId) => <EditJob orgId={orgId} />}</RequireApprovedOrg>;
}

function EditJob({ orgId }: { orgId: string }) {
  const { jobId = '' } = useParams();
  const job = useOrgJob(orgId, jobId);
  return (
    <Page>
      <PageHeader title="Edit job" description="Existing applications keep the requirements they were submitted with." back={{ to: `/recruiter/jobs/${jobId}`, label: 'Job' }} />
      {job.isPending ? (
        <LoadingState label="Loading job…" />
      ) : job.isError ? (
        <ErrorState error={job.error} onRetry={() => void job.refetch()} />
      ) : job.data.status === 'CLOSED' ? (
        <EmptyState title="Closed jobs cannot be edited" />
      ) : (
        <JobForm key={job.data.updatedAt} orgId={orgId} jobId={jobId} initial={jobToForm(job.data)} />
      )}
    </Page>
  );
}

function JobForm({ orgId, jobId, initial }: { orgId: string; jobId?: string; initial: JobFormState }) {
  const navigate = useNavigate();
  const catalog = useSkillCatalog();
  const save = useSaveJob(orgId, jobId);
  const [form, setForm] = useState(initial);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  const error = (field: string) => localErrors[field] ?? fieldError(save.error, field);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = formToInput(form);
    if ('errors' in result) {
      setLocalErrors(result.errors);
      return;
    }
    setLocalErrors({});
    save.mutate(result.input, { onSuccess: (saved) => void navigate(`/recruiter/jobs/${saved.id}`) });
  }

  function updateSkill(index: number, patch: Partial<JobFormState['skills'][number]>) {
    setForm({ ...form, skills: form.skills.map((s, i) => (i === index ? { ...s, ...patch } : s)) });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <FormAlert message={Object.keys(localErrors).length > 0 ? 'Check the highlighted fields.' : formError(save.error)} />
      <Card className="space-y-4">
        <TextField label="Title" required maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={error('title')} />
        <TextAreaField
          label="Description"
          required
          rows={8}
          maxLength={8000}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          error={error('description')}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField label="Job type" value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value as JobFormState['employmentType'] })}>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {enumLabel(t)}
              </option>
            ))}
          </SelectField>
          <SelectField label="Experience" value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value as JobFormState['experienceLevel'] })}>
            {EXPERIENCE_LEVELS.map((l) => (
              <option key={l} value={l}>
                {enumLabel(l)}
              </option>
            ))}
          </SelectField>
          <SelectField label="Work mode" value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value as JobFormState['workMode'] })}>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {enumLabel(m)}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Location" required maxLength={120} placeholder="e.g. Dhaka" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} error={error('location')} />
          <TextField
            label="Application deadline"
            type="datetime-local"
            required
            hint="Your local time"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            error={error('deadline')}
          />
          <TextField label="Minimum salary (BDT / month)" inputMode="numeric" value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: e.target.value })} error={error('salaryMin')} hint="Optional" />
          <TextField label="Maximum salary (BDT / month)" inputMode="numeric" value={form.salaryMax} onChange={(e) => setForm({ ...form, salaryMax: e.target.value })} error={error('salaryMax')} hint="Optional" />
        </div>
      </Card>

      <Card>
        <fieldset>
          <legend className="text-lg font-semibold">Skills</legend>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Students are matched on verified levels: required skills weigh twice as much as preferred ones. With no skills, no match score is shown.
          </p>
          {error('skills') && <p className="mt-2 text-sm text-red-700 dark:text-red-300">{error('skills')}</p>}
          {catalog.isError && <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />}
          <ul className="mt-4 space-y-3">
            {form.skills.map((row, index) => (
              <li key={index} className="grid items-end gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_9rem_10rem_auto] dark:border-slate-800">
                <SkillSelect catalog={catalog.data ?? []} value={row.skillId} onChange={(skillId) => updateSkill(index, { skillId })} index={index} />
                <SelectField label="Importance" value={row.required ? 'required' : 'preferred'} onChange={(e) => updateSkill(index, { required: e.target.value === 'required' })}>
                  <option value="required">Required</option>
                  <option value="preferred">Preferred</option>
                </SelectField>
                <SelectField label="Minimum level" value={row.minLevel} onChange={(e) => updateSkill(index, { minLevel: Number(e.target.value) })} error={fieldError(save.error, `skills[${index}].minLevel`)}>
                  {[1, 2, 3].map((l) => (
                    <option key={l} value={l}>
                      {levelName(l)}
                    </option>
                  ))}
                </SelectField>
                <Button variant="secondary" onClick={() => setForm({ ...form, skills: form.skills.filter((_, i) => i !== index) })} aria-label={`Remove skill ${index + 1}`}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
          <Button
            variant="secondary"
            className="mt-3"
            disabled={form.skills.length >= MAX_JOB_SKILLS || !catalog.data}
            onClick={() => setForm({ ...form, skills: [...form.skills, { skillId: '', required: true, minLevel: 1 }] })}
          >
            Add skill
          </Button>
        </fieldset>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" busy={save.isPending}>
          {save.isPending ? 'Saving…' : jobId ? 'Save changes' : 'Save draft'}
        </Button>
      </div>
    </form>
  );
}

function SkillSelect({ catalog, value, onChange, index }: { catalog: Skill[]; value: string; onChange: (id: string) => void; index: number }) {
  return (
    <SelectField label={`Skill ${index + 1}`} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Choose a skill</option>
      {catalog.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </SelectField>
  );
}
