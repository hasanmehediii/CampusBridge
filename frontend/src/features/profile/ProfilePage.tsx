import { useRef, useState, type FormEvent } from 'react';
import { describeError } from '../../api/errors';
import { EmptyState, ErrorState, LoadingState } from '../../components/feedback';
import { Badge, Button, fieldError, FormAlert, formError, TextAreaField, TextField } from '../../components/form';
import { useLanguage } from '../../lib/i18n';
import { cleanGithubInput, cleanWebInput, stripGithubPrefix, stripHttpsPrefix, toGithubUrl, toHttpsUrl } from '../../lib/urls';
import {
  checkCvFile,
  cvDownloadUrl,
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
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
          {t.profile.title}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{t.profile.subtitle}</p>
      </div>
      {profile.isPending ? (
        <LoadingState label={t.profile.loadingProfile} />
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
  const { lang, t } = useLanguage();
  const [form, setForm] = useState({
    fullName: profile.fullName,
    university: text(profile.university),
    degree: text(profile.degree),
    department: text(profile.department),
    semester: profile.semester?.toString() ?? '',
    graduationYear: profile.graduationYear?.toString() ?? '',
    cgpa: profile.cgpa?.toString() ?? '',
    githubUrl: stripGithubPrefix(profile.githubUrl),
    portfolioUrl: stripHttpsPrefix(profile.portfolioUrl),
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
      githubUrl: toGithubUrl(form.githubUrl),
      portfolioUrl: toHttpsUrl(form.portfolioUrl),
      bio: optionalText(form.bio),
    });
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      noValidate
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{t.profile.academicHeading}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">{profile.email}</p>
      </div>
      <FormAlert message={formError(update.error, lang)} />
      <TextField
        label={t.profile.fullName}
        required
        value={form.fullName}
        onChange={set('fullName')}
        error={err('fullName')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t.profile.university}
          value={form.university}
          onChange={set('university')}
          error={err('university')}
        />
        <TextField
          label={t.profile.degree}
          placeholder="BSc"
          value={form.degree}
          onChange={set('degree')}
          error={err('degree')}
        />
        <TextField
          label={t.profile.department}
          placeholder="CSE"
          value={form.department}
          onChange={set('department')}
          error={err('department')}
        />
        <TextField
          label={t.profile.semester}
          type="number"
          min={1}
          max={16}
          value={form.semester}
          onChange={set('semester')}
          error={err('semester')}
        />
        <TextField
          label={t.profile.graduationYear}
          type="number"
          min={1990}
          max={2100}
          value={form.graduationYear}
          onChange={set('graduationYear')}
          error={err('graduationYear')}
        />
        <TextField
          label={t.profile.cgpa}
          type="number"
          step="0.01"
          min={0}
          max={4}
          hint={t.profile.cgpaHint}
          value={form.cgpa}
          onChange={set('cgpa')}
          error={err('cgpa')}
        />
        <TextField
          label={t.profile.githubUrl}
          type="text"
          inputMode="url"
          prefix="https://github.com/"
          placeholder="username"
          value={form.githubUrl}
          onChange={(e) => setForm((current) => ({ ...current, githubUrl: cleanGithubInput(e.target.value) }))}
          error={err('githubUrl')}
        />
        <TextField
          label={t.profile.portfolioUrl}
          type="text"
          inputMode="url"
          prefix="https://"
          placeholder="your-portfolio.vercel.app"
          value={form.portfolioUrl}
          onChange={(e) => setForm((current) => ({ ...current, portfolioUrl: cleanWebInput(e.target.value) }))}
          error={err('portfolioUrl')}
        />
      </div>
      <TextAreaField label={t.profile.bio} rows={4} value={form.bio} onChange={set('bio')} error={err('bio')} />
      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" busy={update.isPending}>
          {update.isPending ? t.common.saving : t.profile.saveProfile}
        </Button>
        {update.isSuccess && (
          <span role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            {t.common.saved}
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
  const { lang, t } = useLanguage();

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
    <section
      aria-labelledby="cv-heading"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="cv-heading" className="text-lg font-semibold text-slate-950 dark:text-white">
            {t.profile.cvsHeading}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.profile.cvsHint}</p>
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
            {upload.isPending ? t.profile.uploadingCv : t.profile.uploadCv}
          </Button>
        </div>
      </div>
      <FormAlert
        message={localError ?? formError(upload.error, lang) ?? (remove.isError ? describeError(remove.error, lang) : null)}
      />
      {cvs.isPending ? (
        <LoadingState label={t.profile.loadingCvs} />
      ) : cvs.isError ? (
        <ErrorState error={cvs.error} onRetry={() => void cvs.refetch()} />
      ) : cvs.data.length === 0 ? (
        <EmptyState title={t.profile.noCvTitle}>{t.profile.noCvBody}</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {cvs.data.map((cv) => (
            <li key={cv.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div className="min-w-0">
                <a
                  href={cvDownloadUrl(cv.id)}
                  className="font-medium break-all text-indigo-700 hover:underline dark:text-indigo-300"
                >
                  {cv.fileName}
                </a>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {formatSize(cv.sizeBytes)} · {t.profile.uploadedPrefix} {new Date(cv.uploadedAt).toLocaleString()}
                </p>
              </div>
              <Button
                variant="secondary"
                busy={remove.isPending && remove.variables === cv.id}
                onClick={() => {
                  if (window.confirm(`${t.profile.confirmDeleteCv} ${cv.fileName}?`)) {
                    remove.mutate(cv.id);
                  }
                }}
                aria-label={`${t.common.delete} ${cv.fileName}`}
              >
                {t.common.delete}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SkillsSection() {
  const skills = useSkills();
  const { t } = useLanguage();
  const levels = t.common.skillLevels;

  return (
    <section
      aria-labelledby="skills-heading"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 id="skills-heading" className="text-lg font-semibold text-slate-950 dark:text-white">
          {t.profile.skillsHeading}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.profile.skillsSubtitle}</p>
      </div>
      {skills.isPending ? (
        <LoadingState label={t.profile.loadingSkills} />
      ) : skills.isError ? (
        <ErrorState error={skills.error} onRetry={() => void skills.refetch()} />
      ) : skills.data.length === 0 ? (
        <EmptyState title={t.profile.noSkillsTitle}>{t.profile.noSkillsBody}</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th scope="col" className="py-2.5 pr-4">
                  {t.profile.colSkill}
                </th>
                <th scope="col" className="py-2.5 pr-4">
                  {t.profile.colVerified}
                </th>
                <th scope="col" className="py-2.5">
                  {t.profile.colDeclared}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {skills.data.map((skill) => (
                <tr key={skill.skillId}>
                  <td className="py-3 pr-4">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{skill.name}</span>
                    <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{skill.category}</span>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge tone={skill.verifiedLevel > 0 ? 'success' : 'neutral'}>
                      {levels[skill.verifiedLevel] ?? levels[0]}
                    </Badge>
                    {skill.evidenceAt && (
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                        {new Date(skill.evidenceAt).toLocaleDateString()}
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-slate-700 dark:text-slate-300">{levels[skill.declaredLevel] ?? levels[0]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
