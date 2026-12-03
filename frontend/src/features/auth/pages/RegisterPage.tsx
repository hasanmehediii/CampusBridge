import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, fieldError, FormAlert, formError, TextAreaField, TextField } from '../../../components/form';
import { useLanguage } from '../../../lib/i18n';
import { cleanWebInput, toHttpsUrl } from '../../../lib/urls';
import { useMe, useRegisterRecruiter, useRegisterStudent } from '../api';
import { homeFor } from '../types';
import { AuthCard, EyeIcon, EyeOffIcon } from './LoginPage';

type AccountType = 'student' | 'recruiter';

const blankToNull = (value: string) => (value.trim() === '' ? null : value.trim());

export function RegisterPage() {
  const me = useMe();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const student = useRegisterStudent();
  const recruiter = useRegisterRecruiter();
  const { lang, t } = useLanguage();

  const initialType: AccountType = searchParams.get('type') === 'recruiter' ? 'recruiter' : 'student';
  const [type, setType] = useState<AccountType>(initialType);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    organizationName: '',
    organizationWebsite: '',
    organizationDescription: '',
  });

  const mutation = type === 'student' ? student : recruiter;
  const busy = student.isPending || recruiter.isPending;

  if (me.data && !busy) {
    return <Navigate to={homeFor(me.data.role)} replace />;
  }

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const done = {
      onSuccess: (user: { role: 'STUDENT' | 'RECRUITER' | 'ADMIN' }) => void navigate(homeFor(user.role), { replace: true }),
    };
    const account = { fullName: form.fullName, email: form.email, password: form.password };
    if (type === 'student') {
      student.mutate(account, done);
    } else {
      recruiter.mutate(
        {
          ...account,
          organizationName: form.organizationName,
          organizationWebsite: toHttpsUrl(form.organizationWebsite),
          organizationDescription: blankToNull(form.organizationDescription),
        },
        done,
      );
    }
  }

  const error = mutation.error;
  const passwordOk = form.password.length >= 10 && form.password.length <= 72;

  return (
    <AuthCard title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle}>
      <div role="radiogroup" aria-label={t.auth.accountTypeLabel} className="mb-6 grid grid-cols-2 gap-3">
        {(['student', 'recruiter'] as const).map((value) => {
          const selected = type === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setType(value)}
              className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                selected
                  ? 'border-emerald-700 bg-emerald-50/90 text-emerald-950 ring-1 ring-emerald-700 dark:border-emerald-400 dark:bg-emerald-950/70 dark:text-emerald-100 dark:ring-emerald-400'
                  : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-200 dark:hover:border-slate-600'
              }`}
            >
              <span className="flex w-full items-center justify-between gap-2 text-sm font-semibold">
                <span>{value === 'student' ? t.auth.studentType : t.auth.recruiterType}</span>
                <span
                  aria-hidden="true"
                  className={`size-3.5 rounded-full border-2 ${
                    selected
                      ? 'border-emerald-700 bg-emerald-700 ring-2 ring-emerald-200 dark:border-emerald-400 dark:bg-emerald-400 dark:ring-emerald-900'
                      : 'border-slate-400 dark:border-slate-600'
                  }`}
                />
              </span>
              <span className="mt-1 text-xs leading-snug text-slate-600 dark:text-slate-400">
                {value === 'student' ? t.auth.studentTypeDesc : t.auth.recruiterTypeDesc}
              </span>
            </button>
          );
        })}
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormAlert message={formError(error, lang)} />
        <TextField
          label={t.auth.fullNameLabel}
          autoComplete="name"
          placeholder={t.auth.fullNamePlaceholder}
          required
          value={form.fullName}
          onChange={set('fullName')}
          error={fieldError(error, 'fullName')}
        />
        <TextField
          label={t.auth.emailLabel}
          type="email"
          autoComplete="email"
          placeholder={t.auth.emailPlaceholder}
          required
          value={form.email}
          onChange={set('email')}
          error={fieldError(error, 'email')}
        />
        <div>
          <TextField
            label={t.auth.passwordLabel}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder={t.auth.passwordPlaceholder}
            required
            minLength={10}
            maxLength={72}
            hint={t.auth.passwordHint}
            value={form.password}
            onChange={set('password')}
            error={fieldError(error, 'password')}
            endAdornment={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={t.auth.toggleVisibility}
                aria-pressed={showPassword}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
              </button>
            }
          />
          {form.password.length > 0 && (
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">{t.auth.passwordStrengthLabel}</span>
              <span
                className={
                  passwordOk
                    ? 'font-medium text-emerald-700 dark:text-emerald-400'
                    : 'font-medium text-amber-700 dark:text-amber-300'
                }
              >
                {passwordOk ? t.auth.passwordStrengthReady : t.auth.passwordStrengthShort} ({form.password.length}/10+)
              </span>
            </div>
          )}
        </div>

        {type === 'recruiter' && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <TextField
              label={t.auth.orgNameLabel}
              placeholder={t.auth.orgNamePlaceholder}
              required
              value={form.organizationName}
              onChange={set('organizationName')}
              error={fieldError(error, 'organizationName')}
            />
            <TextField
              label={t.auth.orgWebsiteLabel}
              type="text"
              inputMode="url"
              prefix="https://"
              placeholder="company.example.com"
              value={form.organizationWebsite}
              onChange={(e) => setForm((current) => ({ ...current, organizationWebsite: cleanWebInput(e.target.value) }))}
              error={fieldError(error, 'organizationWebsite')}
            />
            <TextAreaField
              label={t.auth.orgDescriptionLabel}
              placeholder={t.auth.orgDescriptionPlaceholder}
              rows={3}
              value={form.organizationDescription}
              onChange={set('organizationDescription')}
              error={fieldError(error, 'organizationDescription')}
            />
            <p className="rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              {t.auth.orgApprovalNotice}
            </p>
          </div>
        )}

        <Button type="submit" busy={busy} className="mt-2 w-full">
          {busy ? t.auth.creatingAccountBtn : t.auth.createAccountBtn}
        </Button>
      </form>

      <p className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
        {t.auth.alreadyRegisteredPrompt}{' '}
        <Link to="/login" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-300">
          {t.auth.signInLink}
        </Link>
      </p>
    </AuthCard>
  );
}
