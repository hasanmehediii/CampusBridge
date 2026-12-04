import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLogout, useMe } from '../features/auth/api';
import type { Role } from '../features/auth/types';
import { useLanguage } from '../lib/i18n';
import { useTheme } from '../lib/theme';
import { BrandLogo } from './BrandLogo';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
    isActive
      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200'
      : 'text-slate-600 hover:bg-emerald-50/70 hover:text-emerald-950 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
  }`;

const sectionLinkClass =
  'rounded-full px-3.5 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-emerald-50/70 hover:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white';

export function Navbar() {
  const me = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = me.data ?? null;

  const roleNav: Record<Role, { to: string; label: string; end?: boolean }[]> = {
    STUDENT: [
      { to: '/dashboard', label: t.nav.dashboard },
      { to: '/learn', label: t.nav.learn },
      { to: '/practice', label: t.nav.practice },
      { to: '/skills', label: t.nav.skills },
      { to: '/jobs', label: t.nav.jobs },
      { to: '/applications', label: t.nav.applications },
      { to: '/profile', label: t.nav.profile },
    ],
    RECRUITER: [
      { to: '/recruiter/jobs', label: t.nav.jobs },
      { to: '/recruiter/tests', label: t.nav.tests },
      { to: '/recruiter', label: t.nav.organization, end: true },
      { to: '/learn', label: t.nav.learn },
    ],
    ADMIN: [
      { to: '/admin/organizations', label: t.nav.organizations },
      { to: '/learn', label: t.nav.learn },
    ],
  };

  const publicSections = [
    { id: 'workflow', label: t.nav.workflow },
    { id: 'tracks', label: t.nav.tracks },
    { id: 'matching', label: t.nav.matching },
  ];

  function goToSection(id: string) {
    setMobileOpen(false);
    if (location.pathname === '/') {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    void navigate(`/#${id}`);
  }

  function handleSignOut() {
    setMobileOpen(false);
    logout.mutate(undefined, {
      onSettled: () => void navigate('/', { replace: true }),
    });
  }

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-8 lg:px-10">
      <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-3 rounded-full border border-emerald-950/10 bg-white/90 px-4 shadow-[0_8px_30px_rgba(6,78,59,0.06)] backdrop-blur-md transition-colors sm:px-6 dark:border-emerald-500/15 dark:bg-slate-900/90 dark:shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-5">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 rounded-full font-bold tracking-tight text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-white"
          >
            <BrandLogo className="size-8 shrink-0" />
            <span className="text-base sm:text-lg">{t.common.brand}</span>
          </Link>

          <nav aria-label={t.nav.mainLabel} className="hidden items-center gap-0.5 xl:flex">
            {user
              ? roleNav[user.role].map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                    {item.label}
                  </NavLink>
                ))
              : publicSections.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToSection(item.id)}
                    className={sectionLinkClass}
                  >
                    {item.label}
                  </button>
                ))}
            <NavLink to="/docs" className={navLinkClass}>
              {t.nav.docs}
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Language Switcher Pill */}
          <div
            role="group"
            aria-label={t.nav.switchLanguage}
            className="inline-flex items-center rounded-full border border-slate-200/90 bg-slate-100/80 p-0.5 text-xs font-semibold dark:border-slate-700/80 dark:bg-slate-950/80"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`rounded-full px-2.5 py-1 transition focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                lang === 'en'
                  ? 'bg-white text-emerald-800 shadow-xs dark:bg-emerald-950 dark:text-emerald-200'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('bn')}
              aria-pressed={lang === 'bn'}
              className={`rounded-full px-2.5 py-1 transition focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                lang === 'bn'
                  ? 'bg-white text-emerald-800 shadow-xs dark:bg-emerald-950 dark:text-emerald-200'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              বাংলা
            </button>
          </div>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark}
            title={theme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:border-slate-700/80 dark:bg-slate-950/80 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {theme === 'dark' ? (
              <>
                <SunIcon className="size-3.5 text-amber-400" />
                <span className="hidden sm:inline">{t.nav.themeDarkLabel}</span>
              </>
            ) : (
              <>
                <MoonIcon className="size-3.5 text-emerald-700" />
                <span className="hidden sm:inline">{t.nav.themeLightLabel}</span>
              </>
            )}
          </button>

          {/* Desktop Auth Controls */}
          <div className="hidden items-center gap-1.5 xl:flex">
            {user ? (
              <>
                <div className="flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/70 py-1 pr-2.5 pl-1.5 dark:border-emerald-900/70 dark:bg-emerald-950/60">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white dark:bg-emerald-500 dark:text-slate-950"
                  >
                    {user.displayName.trim().charAt(0).toUpperCase() || 'U'}
                  </span>
                  <span className="sr-only max-w-32 truncate text-xs font-medium text-slate-800 2xl:not-sr-only dark:text-slate-200">
                    {user.displayName}
                  </span>
                  <span className="hidden rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-800 2xl:inline dark:bg-slate-900 dark:text-emerald-300">
                    {t.common.roles[user.role]}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={logout.isPending}
                  onClick={handleSignOut}
                  className="rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t.common.signOut}
                </button>
              </>
            ) : (
              !me.isPending && (
                <>
                  <NavLink to="/login" className={navLinkClass}>
                    {t.common.signIn}
                  </NavLink>
                  <Link
                    to="/register"
                    className="rounded-full bg-emerald-800 px-4 py-1.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                  >
                    {t.common.register}
                  </Link>
                </>
              )
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="inline-flex size-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-700 xl:hidden dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <CloseIcon className="size-4" /> : <MenuIcon className="size-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-[1380px] rounded-3xl border border-slate-200/90 bg-white/95 p-4 shadow-xl backdrop-blur-md xl:hidden dark:border-slate-800 dark:bg-slate-900/95">
          <nav aria-label={t.nav.mainLabel} className="flex flex-col gap-1">
            {user
              ? roleNav[user.role].map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass}
                  >
                    {item.label}
                  </NavLink>
                ))
              : publicSections.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToSection(item.id)}
                    className={`text-left ${sectionLinkClass}`}
                  >
                    {item.label}
                  </button>
                ))}
            <NavLink to="/docs" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t.nav.docs}
            </NavLink>
          </nav>

          <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {user.displayName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.common.roles[user.role]}</p>
                </div>
                <button
                  type="button"
                  disabled={logout.isPending}
                  onClick={handleSignOut}
                  className="rounded-full border border-slate-300 px-3.5 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t.common.signOut}
                </button>
              </div>
            ) : (
              !me.isPending && (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex justify-center rounded-full border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {t.common.signIn}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex justify-center rounded-full bg-emerald-800 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                  >
                    {t.common.register}
                  </Link>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}
