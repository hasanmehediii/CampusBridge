import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useLanguage } from '../lib/i18n';

/** App shell with global Navbar, Footer, theme, and Bangla/English language controls. */
export function AppLayout() {
  const { t } = useLanguage();
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f5faf8] text-slate-950 transition-colors duration-200 dark:bg-[#060f12] dark:text-slate-50">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md focus:outline-2 focus:outline-emerald-700 dark:focus:bg-slate-900"
      >
        {t.common.skipToContent}
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
      <p className="text-sm font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{t.guards.notFoundTitle}</h1>
      <p className="mt-3 text-slate-600 dark:text-slate-400">{t.guards.notFoundBody}</p>
      <Link
        to="/"
        className="mt-8 inline-flex rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
      >
        {t.common.backToHome}
      </Link>
    </div>
  );
}
