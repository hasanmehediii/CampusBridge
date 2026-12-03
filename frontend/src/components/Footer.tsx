import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-emerald-950/10 bg-white/90 transition-colors dark:border-emerald-500/15 dark:bg-[#050c0f]">
      <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-8 lg:px-12 lg:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-bold tracking-tight text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-white"
            >
              <BrandLogo className="size-8 shrink-0" />
              <span className="text-lg">{t.common.brand}</span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{t.footer.tagline}</p>
            <span className="mt-4 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300">
              {t.footer.marketBadge}
            </span>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-slate-900 uppercase dark:text-slate-100">
              {t.footer.platformHeading}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/" className="transition hover:text-emerald-700 dark:hover:text-emerald-300">
                  {t.footer.homeLink}
                </Link>
              </li>
              <li>
                <Link to="/#workflow" className="transition hover:text-emerald-700 dark:hover:text-emerald-300">
                  {t.footer.workflowLink}
                </Link>
              </li>
              <li>
                <Link to="/#matching" className="transition hover:text-emerald-700 dark:hover:text-emerald-300">
                  {t.footer.matchingLink}
                </Link>
              </li>
              <li>
                <Link to="/docs" className="transition hover:text-emerald-700 dark:hover:text-emerald-300">
                  {t.footer.docsLink}
                </Link>
              </li>
              <li>
                <Link to="/learn" className="transition hover:text-emerald-700 dark:hover:text-emerald-300">
                  {t.footer.learnLink}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-slate-900 uppercase dark:text-slate-100">
              {t.footer.tracksHeading}
            </h2>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {t.footer.trackNames.map((name) => (
                <li key={name}>
                  <Link to="/#tracks" className="transition hover:text-emerald-700 dark:hover:text-emerald-300">
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-slate-900 uppercase dark:text-slate-100">
              {t.footer.trustHeading}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/register" className="transition hover:text-emerald-700 dark:hover:text-emerald-300">
                  {t.footer.studentSignUp}
                </Link>
              </li>
              <li>
                <Link to="/register?type=recruiter" className="transition hover:text-emerald-700 dark:hover:text-emerald-300">
                  {t.footer.recruiterSignUp}
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-emerald-700 dark:hover:text-emerald-300">
                  {t.footer.signInLink}
                </Link>
              </li>
            </ul>
            <div className="mt-5 space-y-1.5 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <p>{t.footer.privacyNote}</p>
              <p>{t.footer.biasFreeNote}</p>
              <p>{t.footer.utcNote}</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-slate-800 dark:text-slate-400">
          <p>{t.footer.copyright}</p>
          <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">REST /api/v1 · Session + CSRF</p>
        </div>
      </div>
    </footer>
  );
}
