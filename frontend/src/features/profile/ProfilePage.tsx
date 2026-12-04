import { useMemo, useRef, useState, type FormEvent } from 'react';
import { describeError } from '../../api/errors';
import { EmptyState, ErrorState, LoadingState } from '../../components/feedback';
import { Badge, Button, fieldError, FormAlert, formError, TextAreaField, TextField } from '../../components/form';
import { Page } from '../../components/layout';
import { formatDate, formatDateTime } from '../../lib/format';
import { formatTemplate, useLanguage } from '../../lib/i18n';
import { cleanGithubInput, cleanWebInput, stripGithubPrefix, stripHttpsPrefix, toGithubUrl, toHttpsUrl } from '../../lib/urls';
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

const panelClass = 'min-w-0 rounded-3xl border border-emerald-950/10 bg-white shadow-xs dark:border-emerald-400/15 dark:bg-slate-900';

export function ProfilePage() {
  const profile = useProfile();
  const { t } = useLanguage();
  const student = profile.data;

  return (
    <Page wide>
      <ProfileHeader student={student} />
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-6">
        <div id="profile-details" className="min-w-0 scroll-mt-24" tabIndex={-1}>
          {profile.isPending ? (
            <LoadingState label={t.profile.loadingProfile} />
          ) : profile.isError ? (
            <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
          ) : (
            <ProfileForm key={profile.data.userId} profile={profile.data} />
          )}
        </div>
        <div className="grid min-w-0 gap-5 lg:gap-6">
          <CvSection />
          <SkillsSection />
        </div>
      </div>
    </Page>
  );
}

function ProfileHeader({ student }: { student?: StudentProfile }) {
  const { t } = useLanguage();
  const initials = student?.fullName.trim().split(/\s+/u).slice(0, 2)
    .map((word) => Array.from(word)[0]).join('').toLocaleUpperCase();
  const academic = [student?.department, student?.university].filter(Boolean).join(' · ');
  const sections = [
    { id: 'profile-details', label: t.profile.academicHeading },
    { id: 'profile-cvs', label: t.profile.cvsHeading },
    { id: 'profile-skills', label: t.profile.skillLevelsLink },
  ];

  return (
    <header className="relative isolate overflow-hidden rounded-3xl bg-[#0c3b2e] px-5 py-6 text-white shadow-sm sm:px-8 sm:py-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_94%_0%,#237e67_0%,transparent_64%)]" />
      <div aria-hidden="true" className="bg-cb-grid pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:linear-gradient(to_left,black,transparent_75%)]" />
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0">
          <h1 className="text-sm font-semibold text-emerald-100">{t.profile.title}</h1>
          {student && (
            <div className="mt-4 flex items-center gap-4 sm:gap-5">
              <div aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-xl font-bold text-emerald-950 ring-4 ring-white/10 sm:size-16 sm:text-2xl">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-2xl leading-tight font-bold tracking-tight [overflow-wrap:anywhere] sm:text-4xl">{student.fullName}</p>
                {academic && <p className="mt-1 text-sm text-emerald-50 [overflow-wrap:anywhere]">{academic}</p>}
                <p className="mt-1 text-sm text-emerald-100 [overflow-wrap:anywhere]">{student.email}</p>
              </div>
            </div>
          )}
        </div>
        <nav aria-label={t.profile.title} className="flex flex-wrap gap-2">
          {sections.map(({ id, label }) => (
            <a key={id} href={`#${id}`} className="rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              {label}
            </a>
          ))}
        </nav>
      </div>
    </header>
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
      className={panelClass}
      aria-labelledby="profile-heading"
      noValidate
    >
      <div className="space-y-5 p-5 sm:p-7">
        <h2 id="profile-heading" className="text-xl font-semibold tracking-tight text-slate-950 dark:text-white">{t.profile.academicHeading}</h2>
        <FormAlert message={formError(update.error, lang)} />
        <TextField
          label={t.profile.fullName}
          autoComplete="name"
          required
          value={form.fullName}
          onChange={set('fullName')}
          error={err('fullName')}
        />
        <TextAreaField label={t.profile.bio} rows={3} value={form.bio} onChange={set('bio')} error={err('bio')} />
        <section aria-labelledby="education-heading" className="border-t border-slate-200 pt-5 dark:border-slate-800">
          <h3 id="education-heading" className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">{t.profile.educationHeading}</h3>
          <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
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
          </div>
        </section>
        <section aria-labelledby="profile-links-heading" className="border-t border-slate-200 pt-5 dark:border-slate-800">
          <h3 id="profile-links-heading" className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">{t.profile.linksHeading}</h3>
          <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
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
              placeholder="example.com"
              value={form.portfolioUrl}
              onChange={(e) => setForm((current) => ({ ...current, portfolioUrl: cleanWebInput(e.target.value) }))}
              error={err('portfolioUrl')}
            />
          </div>
        </section>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3 rounded-b-3xl border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-7 dark:border-slate-800 dark:bg-slate-950/40">
        {update.isSuccess && (
          <span role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            {t.common.saved}
          </span>
        )}
        <Button type="submit" busy={update.isPending}>
          {update.isPending ? t.common.saving : t.profile.saveProfile}
        </Button>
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
      id="profile-cvs"
      aria-labelledby="cv-heading"
      tabIndex={-1}
      className={`${panelClass} scroll-mt-24 space-y-4 p-5 sm:p-6`}
    >
      <header>
        <h2 id="cv-heading" className="text-xl font-semibold tracking-tight text-slate-950 dark:text-white">{t.profile.cvsHeading}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{t.profile.cvsHint}</p>
      </header>
      <input ref={input} id="cv-upload" type="file" accept="application/pdf,.pdf" hidden
        onChange={(event) => choose(event.target.files?.[0])} />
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
        <ul className="space-y-2.5">
          {cvs.data.map((cv) => (
            <li key={cv.id} className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="min-w-0">
                <a
                  href={cvDownloadUrl(cv.id)}
                  className="rounded-sm text-sm font-semibold text-emerald-800 [overflow-wrap:anywhere] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-emerald-300"
                >
                  {cv.fileName}
                </a>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {formatSize(cv.sizeBytes)} · {t.profile.uploadedPrefix} {formatDateTime(cv.uploadedAt)}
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
      <Button className="w-full" busy={upload.isPending} onClick={() => input.current?.click()}>
        {upload.isPending ? t.profile.uploadingCv : t.profile.uploadCv}
      </Button>
      <p className="border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
        {t.profile.cvPrivacy}
      </p>
    </section>
  );
}

function SkillsSection() {
  const skills = useSkills();
  const { t } = useLanguage();
  const levels = t.common.skillLevels;

  return (
    <section
      id="profile-skills"
      aria-labelledby="skills-heading"
      tabIndex={-1}
      className={`${panelClass} scroll-mt-24 space-y-4 p-5 sm:p-6`}
    >
      <div>
        <h2 id="skills-heading" className="text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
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
        <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {skills.data.map((skill) => (
            <li key={skill.skillId} className="p-3.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{skill.name}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{skill.category}</p>
              <dl className="mt-2.5 grid grid-cols-2 gap-2 text-xs [&>*]:min-w-0">
                <div>
                  <dt className="mb-1 text-slate-500 dark:text-slate-400">{t.profile.colVerified}</dt>
                  <dd>
                    <Badge tone={skill.verifiedLevel > 0 ? 'success' : 'neutral'}>{levels[skill.verifiedLevel] ?? levels[0]}</Badge>
                    {skill.evidenceAt && <p className="mt-1 text-slate-500 dark:text-slate-400">{formatDate(skill.evidenceAt)}</p>}
                  </dd>
                </div>
                <div>
                  <dt className="mb-1 text-slate-500 dark:text-slate-400">{t.profile.colDeclared}</dt>
                  <dd><Badge>{levels[skill.declaredLevel] ?? levels[0]}</Badge></dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
      {skills.data && <DeclaredSkillsEditor current={skills.data} />}
    </section>
  );
}

function DeclaredSkillsEditor({ current }: { current: StudentSkill[] }) {
  const catalog = useSkillCatalog();
  const update = useUpdateDeclaredSkills();
  const { lang, t } = useLanguage();
  const levelsList = t.common.skillLevels;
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
      <Button className="w-full" variant="secondary" onClick={() => setOpen(true)}>
        {t.profile.editDeclaredBtn}
      </Button>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800"
      aria-labelledby="declared-heading"
    >
      <div>
        <h3 id="declared-heading" className="font-semibold text-slate-950 dark:text-white">
          {t.profile.declaredHeading}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.profile.declaredSubtitle}</p>
      </div>
      {catalog.isPending ? (
        <LoadingState label={t.profile.loadingCatalog} />
      ) : catalog.isError ? (
        <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
      ) : catalog.data.length === 0 ? (
        <EmptyState title={t.profile.emptyCatalogTitle}>{t.profile.emptyCatalogBody}</EmptyState>
      ) : (
        groups.map(([category, items]) => (
          <fieldset key={category} className="space-y-2">
            <legend className="text-xs font-medium text-slate-500 uppercase dark:text-slate-400">{category}</legend>
            {items.map((skill) => (
              <label key={skill.id} className="grid items-center gap-1.5 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,9rem)]">
                <span className="text-slate-800 dark:text-slate-200">{skill.name}</span>
                <select
                  aria-label={`${skill.name} ${t.profile.levelAriaSuffix}`}
                  value={levels[skill.id] ?? 0}
                  onChange={(event) => setLevel(skill.id, Number(event.target.value))}
                  className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-slate-700 dark:bg-slate-900"
                >
                  {levelsList.map((name, level) => (
                    <option key={name} value={level}>
                      {level === 0 ? t.profile.notDeclaredOption : name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
        ))
      )}
      {tooMany && <FormAlert message={formatTemplate(t.profile.maxDeclaredError, { max: MAX_DECLARED_SKILLS })} />}
      <FormAlert message={formError(update.error, lang)} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" busy={update.isPending} disabled={tooMany || !catalog.data?.length}>
          {t.profile.saveSkills}
        </Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          {t.profile.closeBtn}
        </Button>
        {saved && (
          <span role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            {t.common.saved}
          </span>
        )}
      </div>
    </form>
  );
}
