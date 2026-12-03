import { useMemo, useRef, useState, type FormEvent } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../components/feedback';
import { Badge, Button, fieldError, FormAlert, formError, TextAreaField, TextField } from '../../components/form';
import { describeError } from '../../api/errors';
import {
  checkCvFile,
  cvDownloadUrl,
  declaredLevelsOf,
  MAX_DECLARED_SKILLS,
  useSkillCatalog,
  useUpdateDeclaredSkills,
  type DeclaredLevels,
  type StudentSkill,
  useCvs,
  useDeleteCv,
  useProfile,
  useSkills,
  useUpdateProfile,
  useUploadCv,
  type StudentProfile,
} from './api';

export function ProfilePage() {
  const profile = useProfile();

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Your profile</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Academic details and CVs are private. Recruiters see a CV only when you apply to their job.
        </p>
      </div>
      {profile.isPending ? (
        <LoadingState label="Loading your profile…" />
      ) : profile.isError ? (
        <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
      ) : (
        <ProfileForm key={profile.data.userId} profile={profile.data} />
      )}
      <CvSection />
      <SkillsSection />
    </div>
  );
}

const text = (value: string | null) => value ?? '';
const optionalText = (value: string) => (value.trim() === '' ? null : value.trim());
const optionalNumber = (value: string) => (value.trim() === '' ? null : Number(value));

function ProfileForm({ profile }: { profile: StudentProfile }) {
  const update = useUpdateProfile();
  const [form, setForm] = useState({
    fullName: profile.fullName,
    university: text(profile.university),
    degree: text(profile.degree),
    department: text(profile.department),
    semester: profile.semester?.toString() ?? '',
    graduationYear: profile.graduationYear?.toString() ?? '',
    cgpa: profile.cgpa?.toString() ?? '',
    githubUrl: text(profile.githubUrl),
    portfolioUrl: text(profile.portfolioUrl),
    bio: text(profile.bio),
  });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const err = (field: string) => fieldError(update.error, field);

  function submit(event: FormEvent) {
    event.preventDefault();
    update.mutate({
      fullName: form.fullName,
      university: optionalText(form.university),
      degree: optionalText(form.degree),
      department: optionalText(form.department),
      semester: optionalNumber(form.semester),
      graduationYear: optionalNumber(form.graduationYear),
      cgpa: optionalNumber(form.cgpa),
      githubUrl: optionalText(form.githubUrl),
      portfolioUrl: optionalText(form.portfolioUrl),
      bio: optionalText(form.bio),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-200 p-5 dark:border-slate-800" noValidate>
      <h2 className="text-lg font-semibold">Academic profile</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">{profile.email}</p>
      <FormAlert message={formError(update.error)} />
      <TextField label="Full name" required value={form.fullName} onChange={set('fullName')} error={err('fullName')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="University" value={form.university} onChange={set('university')} error={err('university')} />
        <TextField label="Degree" placeholder="BSc" value={form.degree} onChange={set('degree')} error={err('degree')} />
        <TextField label="Department" placeholder="CSE" value={form.department} onChange={set('department')} error={err('department')} />
        <TextField label="Semester" type="number" min={1} max={16} value={form.semester} onChange={set('semester')} error={err('semester')} />
        <TextField
          label="Graduation year"
          type="number"
          min={1990}
          max={2100}
          value={form.graduationYear}
          onChange={set('graduationYear')}
          error={err('graduationYear')}
        />
        <TextField
          label="CGPA"
          type="number"
          step="0.01"
          min={0}
          max={4}
          hint="Private. Never used in job matching."
          value={form.cgpa}
          onChange={set('cgpa')}
          error={err('cgpa')}
        />
        <TextField label="GitHub URL" type="url" placeholder="https://" value={form.githubUrl} onChange={set('githubUrl')} error={err('githubUrl')} />
        <TextField
          label="Portfolio URL"
          type="url"
          placeholder="https://"
          value={form.portfolioUrl}
          onChange={set('portfolioUrl')}
          error={err('portfolioUrl')}
        />
      </div>
      <TextAreaField label="About you" rows={4} value={form.bio} onChange={set('bio')} error={err('bio')} />
      <div className="flex items-center gap-3">
        <Button type="submit" busy={update.isPending}>
          {update.isPending ? 'Saving…' : 'Save profile'}
        </Button>
        {update.isSuccess && (
          <span role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
            Saved
          </span>
        )}
      </div>
    </form>
  );
}

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function CvSection() {
  const cvs = useCvs();
  const upload = useUploadCv();
  const remove = useDeleteCv();
  const input = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  function choose(file: File | undefined) {
    if (!file) {
      return;
    }
    const problem = checkCvFile(file);
    setLocalError(problem);
    if (!problem) {
      upload.mutate(file);
    }
    if (input.current) {
      input.current.value = '';
    }
  }

  return (
    <section aria-labelledby="cv-heading" className="space-y-4 rounded-xl border border-slate-200 p-5 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="cv-heading" className="text-lg font-semibold">
            CVs
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">PDF only, up to 5 MB, up to 5 files.</p>
        </div>
        <div>
          <input
            ref={input}
            id="cv-upload"
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => choose(e.target.files?.[0])}
          />
          <Button busy={upload.isPending} onClick={() => input.current?.click()}>
            {upload.isPending ? 'Uploading…' : 'Upload CV'}
          </Button>
        </div>
      </div>
      <FormAlert message={localError ?? formError(upload.error) ?? (remove.isError ? describeError(remove.error) : null)} />
      {cvs.isPending ? (
        <LoadingState label="Loading CVs…" />
      ) : cvs.isError ? (
        <ErrorState error={cvs.error} onRetry={() => void cvs.refetch()} />
      ) : cvs.data.length === 0 ? (
        <EmptyState title="No CV uploaded yet">Upload a PDF to attach it when you apply for jobs.</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {cvs.data.map((cv) => (
            <li key={cv.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <a href={cvDownloadUrl(cv.id)} className="font-medium break-all text-indigo-700 hover:underline dark:text-indigo-300">
                  {cv.fileName}
                </a>
                <p className="text-xs text-slate-500">
                  {formatSize(cv.sizeBytes)} · uploaded {new Date(cv.uploadedAt).toLocaleString()}
                </p>
              </div>
              <Button
                variant="secondary"
                busy={remove.isPending && remove.variables === cv.id}
                onClick={() => {
                  if (window.confirm(`Delete ${cv.fileName}?`)) {
                    remove.mutate(cv.id);
                  }
                }}
                aria-label={`Delete ${cv.fileName}`}
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const LEVEL_NAMES = ['None', 'Beginner', 'Intermediate', 'Advanced'];

function SkillsSection() {
  const skills = useSkills();
  return (
    <section aria-labelledby="skills-heading" className="space-y-4 rounded-xl border border-slate-200 p-5 dark:border-slate-800">
      <div>
        <h2 id="skills-heading" className="text-lg font-semibold">
          Skills
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Verified levels come only from passed platform assessments. Self-declared levels are shown separately and are not
          used in job matching.
        </p>
      </div>
      {skills.isPending ? (
        <LoadingState label="Loading skills…" />
      ) : skills.isError ? (
        <ErrorState error={skills.error} onRetry={() => void skills.refetch()} />
      ) : skills.data.length === 0 ? (
        <EmptyState title="No skills yet">Pass a platform assessment to earn a verified skill level.</EmptyState>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500 uppercase">
            <tr>
              <th scope="col" className="py-2">Skill</th>
              <th scope="col" className="py-2">Verified</th>
              <th scope="col" className="py-2">Self-declared</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {skills.data.map((skill) => (
              <tr key={skill.skillId}>
                <td className="py-2">
                  <span className="font-medium">{skill.name}</span>
                  <span className="ml-2 text-xs text-slate-500">{skill.category}</span>
                </td>
                <td className="py-2">
                  <Badge tone={skill.verifiedLevel > 0 ? 'success' : 'neutral'}>{LEVEL_NAMES[skill.verifiedLevel] ?? 'None'}</Badge>
                  {skill.evidenceAt && (
                    <span className="ml-2 text-xs text-slate-500">{new Date(skill.evidenceAt).toLocaleDateString()}</span>
                  )}
                </td>
                <td className="py-2">{LEVEL_NAMES[skill.declaredLevel] ?? 'None'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {skills.data && <DeclaredSkillsEditor current={skills.data} />}
    </section>
  );
}

function DeclaredSkillsEditor({ current }: { current: StudentSkill[] }) {
  const catalog = useSkillCatalog();
  const update = useUpdateDeclaredSkills();
  const [levels, setLevels] = useState<DeclaredLevels>(() => declaredLevelsOf(current));
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);

  const groups = useMemo(() => {
    const byCategory = new Map<string, NonNullable<typeof catalog.data>>();
    for (const skill of catalog.data ?? []) {
      byCategory.set(skill.category, [...(byCategory.get(skill.category) ?? []), skill]);
    }
    return [...byCategory.entries()];
  }, [catalog.data]);

  const count = Object.values(levels).filter((level) => level > 0).length;
  const tooMany = count > MAX_DECLARED_SKILLS;

  function setLevel(skillId: string, level: number) {
    setSaved(false);
    setLevels((prev) => {
      const next = { ...prev };
      if (level > 0) next[skillId] = level;
      else delete next[skillId];
      return next;
    });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (tooMany) return;
    update.mutate(levels, { onSuccess: () => setSaved(true) });
  }

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Edit self-declared skills
      </Button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800" aria-labelledby="declared-heading">
      <div>
        <h3 id="declared-heading" className="font-semibold">
          Self-declared skills
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Tell recruiters what you know. This never changes your verified level.
        </p>
      </div>
      {catalog.isPending ? (
        <LoadingState label="Loading skill catalog…" />
      ) : catalog.isError ? (
        <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
      ) : catalog.data.length === 0 ? (
        <EmptyState title="Skill catalog is empty">No skills have been added to the platform yet.</EmptyState>
      ) : (
        groups.map(([category, items]) => (
          <fieldset key={category} className="space-y-2">
            <legend className="text-xs font-medium text-slate-500 uppercase">{category}</legend>
            {items.map((skill) => (
              <label key={skill.id} className="flex items-center justify-between gap-4 text-sm">
                <span>{skill.name}</span>
                <select
                  aria-label={`${skill.name} level`}
                  value={levels[skill.id] ?? 0}
                  onChange={(event) => setLevel(skill.id, Number(event.target.value))}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                >
                  {LEVEL_NAMES.map((name, level) => (
                    <option key={name} value={level}>
                      {level === 0 ? 'Not declared' : name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
        ))
      )}
      {tooMany && <FormAlert message={`Declare at most ${MAX_DECLARED_SKILLS} skills.`} />}
      <FormAlert message={formError(update.error)} />
      <div className="flex items-center gap-3">
        <Button type="submit" busy={update.isPending} disabled={tooMany || !catalog.data?.length}>
          Save skills
        </Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          Close
        </Button>
        {saved && (
          <span role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
            Saved
          </span>
        )}
      </div>
    </form>
  );
}
