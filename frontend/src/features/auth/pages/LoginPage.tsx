import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../../components/BrandLogo';
import { Button, FormAlert, formError, TextField } from '../../../components/form';
import { useLanguage } from '../../../lib/i18n';
import { useLogin, useMe } from '../api';
import { homeFor } from '../types';

export function LoginPage() {
  const me = useMe();
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  if (me.data && !login.isPending) {
    return <Navigate to={from ?? homeFor(me.data.role)} replace />;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    login.mutate(
      { email, password },
      { onSuccess: (user) => void navigate(from ?? homeFor(user.role), { replace: true }) },
    );
  }

  return (
    <AuthCard title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormAlert message={formError(login.error, lang)} />
        <TextField
          label={t.auth.emailLabel}
          type="email"
          autoComplete="email"
          placeholder={t.auth.emailPlaceholder}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label={t.auth.passwordLabel}
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder={t.auth.passwordPlaceholder}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
        <Button type="submit" busy={login.isPending} className="mt-2 w-full">
          {login.isPending ? t.common.signingIn : t.common.signIn}
        </Button>
      </form>
      <p className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
        {t.auth.noAccountPrompt}{' '}
        <Link to="/register" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-300">
          {t.auth.createAccountLink}
        </Link>
      </p>
    </AuthCard>
  );
}

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { t } = useLanguage();

  return (
    <div className="relative -mt-17 overflow-x-clip pt-24 pb-12 sm:pt-28 sm:pb-16 lg:pb-20">
      <div
        aria-hidden="true"
        className="bg-cb-grid pointer-events-none absolute inset-0 -z-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-96 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.16),_transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.18),_transparent_65%)]"
      />
      <div className="relative mx-auto grid max-w-5xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Left Informational Panel */}
        <aside className="hidden lg:sticky lg:top-24 lg:col-span-5 lg:block">
          <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-white via-emerald-50/45 to-teal-50/70 p-8 shadow-sm dark:border-emerald-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/35">
            <div className="inline-flex items-center gap-2.5">
              <BrandLogo className="size-8 shrink-0" />
              <span className="text-xs font-semibold tracking-wider text-emerald-800 uppercase dark:text-emerald-300">
                {t.auth.sideEyebrow}
              </span>
            </div>
            <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              {t.auth.sideTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t.auth.sideSubtitle}</p>
            <ul className="mt-6 space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
              {t.auth.sidePoints.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                  <span className="mt-1 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" className="size-2.5" aria-hidden="true">
                      <path d="M3.5 8.5l3 3 6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Right Form Card */}
        <div className="mx-auto w-full max-w-md lg:col-span-7 lg:max-w-lg">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-8 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EyeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function EyeOffIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a21.8 21.8 0 0 1 5.06-5.94" strokeLinecap="round" />
      <path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c6.5 0 10 7 10 7a21.8 21.8 0 0 1-3.17 4.49" strokeLinecap="round" />
      <path d="M1 1l22 22" strokeLinecap="round" />
    </svg>
  );
}
