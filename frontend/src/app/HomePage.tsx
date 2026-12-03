import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { checkBackendHealth } from '../api/health';
import { HeroVisual } from '../components/HeroVisual';
import { useMe } from '../features/auth/api';
import { homeFor } from '../features/auth/types';
import { useLanguage } from '../lib/i18n';

const TRACK_STYLES = [
  {
    iconBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-300',
    badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800/70',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-700',
  },
  {
    iconBg: 'bg-teal-100 text-teal-800 dark:bg-teal-950/90 dark:text-teal-300',
    badge: 'bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-950/70 dark:text-teal-300 dark:ring-teal-800/70',
    hoverBorder: 'hover:border-teal-300 dark:hover:border-teal-700',
  },
  {
    iconBg: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/90 dark:text-cyan-300',
    badge: 'bg-cyan-50 text-cyan-800 ring-cyan-200 dark:bg-cyan-950/70 dark:text-cyan-300 dark:ring-cyan-800/70',
    hoverBorder: 'hover:border-cyan-300 dark:hover:border-cyan-700',
  },
  {
    iconBg: 'bg-sky-100 text-sky-800 dark:bg-sky-950/90 dark:text-sky-300',
    badge: 'bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:ring-sky-800/70',
    hoverBorder: 'hover:border-sky-300 dark:hover:border-sky-700',
  },
  {
    iconBg: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/90 dark:text-indigo-300',
    badge: 'bg-indigo-50 text-indigo-800 ring-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:ring-indigo-800/70',
    hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-700',
  },
  {
    iconBg: 'bg-violet-100 text-violet-800 dark:bg-violet-950/90 dark:text-violet-300',
    badge: 'bg-violet-50 text-violet-800 ring-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:ring-violet-800/70',
    hoverBorder: 'hover:border-violet-300 dark:hover:border-violet-700',
  },
  {
    iconBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/90 dark:text-amber-300',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800/70',
    hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-700',
  },
] as const;

export function HomePage() {
  const { t } = useLanguage();
  const me = useMe();
  const user = me.data ?? null;

  const backendHealth = useQuery({
    queryKey: ['platform', 'health'],
    queryFn: ({ signal }) => checkBackendHealth(signal),
    retry: false,
  });

  const healthMessage = backendHealth.isPending
    ? t.landing.healthChecking
    : backendHealth.isSuccess
      ? t.landing.healthConnected
      : t.landing.healthUnavailable;

  const healthDotClass = backendHealth.isPending
    ? 'bg-amber-500 animate-pulse'
    : backendHealth.isSuccess
      ? 'bg-emerald-500'
      : 'bg-red-500';

  return (
    <div className="overflow-x-clip">
      {/* Hero Section with Grid Pattern & Mint/Teal Gradient Wash */}
      <section className="relative -mt-17 flex min-h-[100dvh] flex-col justify-between overflow-hidden border-b border-emerald-950/10 bg-gradient-to-br from-[#ebf7f3] via-[#f6fbf9] to-[#e4f3ee] pt-17 dark:border-emerald-500/15 dark:from-[#061316] dark:via-[#07191a] dark:to-[#0a211e]">
        {/* Engineering grid overlay with soft radial fade */}
        <div
          aria-hidden="true"
          className="bg-cb-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_60%_40%,black_30%,transparent_85%)]"
        />

        {/* Ambient multi-shade color washes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 size-[420px] rounded-full bg-emerald-300/20 blur-3xl dark:bg-emerald-600/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 size-[460px] rounded-full bg-teal-300/25 blur-3xl dark:bg-teal-500/15"
        />

        {/* Subtle decorative floating geometric accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-32 right-[45%] hidden size-10 rounded-lg border border-teal-600/10 bg-teal-500/5 lg:block dark:border-teal-300/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-24 left-8 hidden size-12 rounded-xl border border-emerald-700/10 bg-emerald-500/5 lg:block dark:border-emerald-300/10"
        />

        <div className="relative mx-auto flex w-full max-w-[1380px] flex-1 items-center px-4 py-6 sm:px-8 lg:px-12 lg:py-8">
          <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Hero Copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-800/15 bg-white/80 py-1 pr-3.5 pl-1.5 text-[11px] font-semibold tracking-wider text-emerald-900 uppercase shadow-xs backdrop-blur-xs dark:border-emerald-400/20 dark:bg-slate-900/75 dark:text-emerald-200">
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" aria-hidden="true" />
                </span>
                {t.landing.eyebrow}
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08] dark:text-white">
                <span>{t.landing.heroBrand}</span>
                <span className="mt-1 block bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-600 bg-clip-text text-transparent dark:from-emerald-300 dark:via-teal-200 dark:to-cyan-300">
                  {t.landing.heroHeadline}
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                {t.landing.heroSubtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                {user ? (
                  <>
                    <Link
                      to={homeFor(user.role)}
                      className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#0c3b2e] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20 transition hover:-translate-y-0.5 hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-emerald-400 dark:text-slate-950 dark:shadow-emerald-500/20 dark:hover:bg-emerald-300"
                    >
                      {t.landing.ctaPrimarySignedIn}
                      <DiagonalArrowIcon className="size-4" />
                    </Link>
                    <Link
                      to="/learn"
                      className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-slate-800 transition hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-slate-200 dark:hover:text-emerald-300"
                    >
                      {t.landing.ctaSecondarySignedIn}
                      <ArrowRightIcon className="size-4" />
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#0c3b2e] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20 transition hover:-translate-y-0.5 hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-emerald-400 dark:text-slate-950 dark:shadow-emerald-500/20 dark:hover:bg-emerald-300"
                    >
                      {t.landing.ctaPrimarySignedOut}
                      <DiagonalArrowIcon className="size-4" />
                    </Link>
                    <a
                      href="#workflow"
                      className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-slate-800 transition hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-slate-200 dark:hover:text-emerald-300"
                    >
                      {t.nav.workflow}
                      <ArrowRightIcon className="size-4" />
                    </a>
                  </>
                )}
              </div>

              {/* Live backend connection status */}
              <div className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                <span aria-hidden="true" className={`size-2 rounded-full ${healthDotClass}`} />
                <span role="status">{healthMessage}</span>
              </div>
            </div>

            {/* Right Hero Dimensional Visual */}
            <div className="lg:col-span-6">
              <HeroVisual />
            </div>
          </div>
        </div>

        {/* Bottom 3-Column Quick-Step Strip (always anchored at bottom of initial 100dvh screen) */}
        <div className="relative mt-auto shrink-0 border-t border-emerald-950/10 bg-white/55 backdrop-blur-xs dark:border-emerald-500/15 dark:bg-slate-950/55">
          <div className="mx-auto grid max-w-[1380px] divide-y divide-emerald-950/10 px-4 sm:px-8 md:grid-cols-3 md:divide-x md:divide-y-0 lg:px-12 dark:divide-emerald-500/15">
            {t.landing.heroQuickSteps.map((step, index) => (
              <a
                key={step.num}
                href={index === 0 ? '#tracks' : index === 1 ? '#workflow' : '#matching'}
                className="group flex items-center justify-between gap-4 py-4 transition hover:bg-emerald-50/60 md:px-6 md:first:pl-0 md:last:pr-0 dark:hover:bg-emerald-950/25"
              >
                <div className="flex items-center gap-3.5">
                  <span className="font-mono text-xs font-semibold text-slate-400 dark:text-slate-500">
                    {step.num}
                  </span>
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-900/10 bg-white text-emerald-800 shadow-xs transition group-hover:border-emerald-500/30 group-hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300 dark:group-hover:bg-emerald-950">
                    <QuickStepIcon index={index} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{step.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{step.subtitle}</p>
                  </div>
                </div>
                <DiagonalArrowIcon className="size-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-700 dark:text-slate-500 dark:group-hover:text-emerald-300" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Two-Sided Workflow Section */}
      <section id="workflow" className="mx-auto max-w-[1380px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
            {t.landing.workflowEyebrow}
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            {t.landing.workflowTitle}
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">{t.landing.workflowSubtitle}</p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Student Card */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-white via-emerald-50/40 to-teal-50/60 p-7 shadow-sm transition hover:border-emerald-300 hover:shadow-md dark:border-emerald-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/35 dark:hover:border-emerald-700">
            <div>
              <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                {t.landing.studentCard.badge}
              </span>
              <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                {t.landing.studentCard.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t.landing.studentCard.description}
              </p>
              <ul className="mt-6 space-y-3">
                {t.landing.studentCard.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8">
              <Link
                to={user?.role === 'STUDENT' ? '/profile' : '/register'}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
              >
                {user?.role === 'STUDENT' ? t.landing.ctaPrimarySignedIn : t.landing.studentCard.cta}
                <ArrowRightIcon className="size-4" />
              </Link>
            </div>
          </div>

          {/* Recruiter Card */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-teal-200/80 bg-gradient-to-br from-white via-teal-50/35 to-cyan-50/60 p-7 shadow-sm transition hover:border-teal-300 hover:shadow-md dark:border-teal-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/35 dark:hover:border-teal-700">
            <div>
              <span className="inline-flex rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-900 dark:bg-teal-950 dark:text-teal-300">
                {t.landing.recruiterCard.badge}
              </span>
              <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                {t.landing.recruiterCard.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t.landing.recruiterCard.description}
              </p>
              <ul className="mt-6 space-y-3">
                {t.landing.recruiterCard.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-teal-600 dark:text-teal-400" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8">
              <Link
                to={user?.role === 'RECRUITER' ? '/recruiter' : '/register?type=recruiter'}
                className="inline-flex items-center gap-2 rounded-full border border-teal-300 bg-white px-5 py-2.5 text-sm font-semibold text-teal-950 shadow-xs transition hover:bg-teal-50 dark:border-teal-700 dark:bg-slate-950 dark:text-teal-200 dark:hover:bg-teal-950/60"
              >
                {user?.role === 'RECRUITER' ? t.landing.ctaPrimarySignedIn : t.landing.recruiterCard.cta}
                <ArrowRightIcon className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7 Core CSE Tracks Section */}
      <section
        id="tracks"
        className="border-y border-emerald-950/10 bg-gradient-to-b from-emerald-50/60 via-white/80 to-teal-50/40 py-16 sm:py-20 dark:border-emerald-500/15 dark:from-emerald-950/20 dark:via-slate-950 dark:to-teal-950/20"
      >
        <div className="mx-auto max-w-[1380px] px-4 sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-300">
                {t.landing.tracksEyebrow}
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                {t.landing.tracksTitle}
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300">{t.landing.tracksSubtitle}</p>
            </div>
            <Link
              to={user ? '/learn' : '/register'}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-900 shadow-xs transition hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
            >
              {t.landing.trackExplore}
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {t.landing.tracks.map((track, idx) => {
              const style = TRACK_STYLES[idx % TRACK_STYLES.length];
              return (
                <Link
                  key={track.slug}
                  to={user ? '/learn' : '/register'}
                  className={`group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-slate-800 dark:bg-slate-900/95 ${style.hoverBorder}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex size-10 items-center justify-center rounded-xl text-sm font-bold ${style.iconBg}`}>
                        0{idx + 1}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style.badge}`}>
                        {track.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-slate-950 transition group-hover:text-emerald-800 dark:text-white dark:group-hover:text-emerald-300">
                      {track.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{track.topics}</p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    {t.landing.trackExplore}
                    <ArrowRightIcon className="size-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Explainable Matching & Integrity Section */}
      <section id="matching" className="mx-auto max-w-[1380px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
              {t.landing.matchingEyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              {t.landing.matchingTitle}
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300">{t.landing.matchingSubtitle}</p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {t.landing.pillars.map((pillar, idx) => (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="inline-flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800/70">
                    <PillarIcon index={idx} />
                  </div>
                  <h3 className="mt-3.5 text-base font-semibold text-slate-950 dark:text-white">{pillar.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Explainable Match Formula Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-white via-emerald-50/40 to-teal-50/70 p-6 shadow-lg shadow-emerald-950/5 dark:border-emerald-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 dark:shadow-black/40">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                  {t.landing.previewBadge}
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">v1 · Deterministic</span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-950 dark:text-white">{t.landing.previewTitle}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t.landing.previewSubtitle}
              </p>

              <div className="mt-5 rounded-2xl border border-slate-200/90 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-950/80">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                      {t.landing.previewSampleLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t.landing.previewSampleRole}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white dark:bg-emerald-500 dark:text-slate-950">
                    {t.landing.previewSampleScoreLabel}
                  </span>
                </div>

                <ul className="mt-4 space-y-2 text-xs">
                  {t.landing.previewSampleBreakdown.map((row) => (
                    <li
                      key={row.skill}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800"
                    >
                      <span className="font-medium text-slate-900 dark:text-slate-100">{row.skill}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-white px-1.5 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                          {row.req}
                        </span>
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {row.verified}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">{row.weight}</span>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {t.landing.previewNote}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-[1380px] px-4 pb-16 sm:px-8 lg:px-12 lg:pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#06382b] via-[#0b5241] to-[#0f766e] px-6 py-12 text-white shadow-xl shadow-emerald-950/15 sm:px-12 sm:py-14 dark:from-[#072920] dark:via-[#0a3c32] dark:to-[#0f5b55]">
          <div aria-hidden="true" className="bg-cb-grid pointer-events-none absolute inset-0 opacity-25" />
          <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.landing.ctaBannerTitle}</h2>
              <p className="mt-3 text-sm leading-relaxed text-emerald-100 sm:text-base">{t.landing.ctaBannerSubtitle}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to={user ? homeFor(user.role) : '/register'}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-emerald-950 shadow-xs transition hover:bg-emerald-50"
              >
                {user ? t.landing.ctaPrimarySignedIn : t.landing.ctaBannerStudent}
                <DiagonalArrowIcon className="size-4" />
              </Link>
              {!user && (
                <Link
                  to="/register?type=recruiter"
                  className="inline-flex items-center justify-center rounded-full border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  {t.landing.ctaBannerRecruiter}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function QuickStepIcon({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true" className="size-4.5">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" strokeLinecap="round" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true" className="size-4.5">
        <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true" className="size-4.5">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" strokeLinecap="round" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" />
    </svg>
  );
}

function DiagonalArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <path d="M6 14L14 6M8 6h6v6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true" className={className}>
      <path d="M4.5 10.5l3.5 3.5 7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PillarIcon({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="size-5">
        <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="size-5">
        <path d="M12 3v18M4 7h16M6 7l-3 7h6l-3-7zM18 7l-3 7h6l-3-7z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (index === 2) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="size-5">
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="size-5">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
