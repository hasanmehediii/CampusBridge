import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { checkBackendHealth } from '../api/health';
import { HeroVisual } from '../components/HeroVisual';
import { useMe } from '../features/auth/api';
import { homeFor } from '../features/auth/types';
import { useLanguage } from '../lib/i18n';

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
    <div className="overflow-x-clip bg-[#f6fbf9] dark:bg-[#061316]">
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
          className="pointer-events-none absolute -top-40 -left-40 size-[560px] bg-[radial-gradient(closest-side,rgba(110,231,183,0.22),rgba(110,231,183,0.10)_55%,transparent)] dark:bg-[radial-gradient(closest-side,rgba(5,150,105,0.18),rgba(5,150,105,0.07)_55%,transparent)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-16 size-[600px] bg-[radial-gradient(closest-side,rgba(94,234,212,0.28),rgba(94,234,212,0.12)_55%,transparent)] dark:bg-[radial-gradient(closest-side,rgba(20,184,166,0.18),rgba(20,184,166,0.07)_55%,transparent)]"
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
      <section id="workflow" className="scroll-mt-20">
        <div className={CONTAINER}>
          <SectionHeader
            eyebrow={t.landing.workflowEyebrow}
            title={t.landing.workflowTitle}
            subtitle={t.landing.workflowSubtitle}
          />

          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {[
              {
                key: 'student',
                content: t.landing.studentCard,
                icon: <CapIcon />,
                to: user?.role === 'STUDENT' ? '/profile' : '/register',
                cta: user?.role === 'STUDENT' ? t.landing.ctaPrimarySignedIn : t.landing.studentCard.cta,
                buttonClass: BTN_PRIMARY,
              },
              {
                key: 'recruiter',
                content: t.landing.recruiterCard,
                icon: <BriefcaseIcon />,
                to: user?.role === 'RECRUITER' ? '/recruiter' : '/register?type=recruiter',
                cta: user?.role === 'RECRUITER' ? t.landing.ctaPrimarySignedIn : t.landing.recruiterCard.cta,
                buttonClass: BTN_SECONDARY,
              },
            ].map((card) => (
              <article key={card.key} className={`${PANEL} flex flex-col justify-between p-7 sm:p-8`}>
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className={`${ICON_CHIP} size-11`}>{card.icon}</span>
                    <span className={BADGE}>{card.content.badge}</span>
                  </div>
                  <h3 className="mt-6 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                    {card.content.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {card.content.description}
                  </p>
                  <ul className="mt-6 space-y-3 border-t border-emerald-950/10 pt-6 dark:border-emerald-400/15">
                    {card.content.points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-8">
                  <Link to={card.to} className={card.buttonClass}>
                    {card.cta}
                    <ArrowRightIcon className="size-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7 Core CSE Tracks Section */}
      <section
        id="tracks"
        className="relative scroll-mt-20 border-y border-emerald-950/10 bg-emerald-50/50 dark:border-emerald-400/10 dark:bg-emerald-950/15"
      >
        <div
          aria-hidden="true"
          className="bg-cb-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_50%_0%,black_10%,transparent_70%)]"
        />
        <div className={`${CONTAINER} relative`}>
          <SectionHeader eyebrow={t.landing.tracksEyebrow} title={t.landing.tracksTitle} subtitle={t.landing.tracksSubtitle} />

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.landing.tracks.map((track, idx) => (
              <Link
                key={track.slug}
                to={user ? '/learn' : '/register'}
                className={`${CARD} ${CARD_INTERACTIVE} group flex flex-col justify-between p-6`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`${ICON_CHIP} size-10 font-mono text-sm font-bold`}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className={BADGE}>{track.tag}</span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-slate-950 transition group-hover:text-emerald-800 dark:text-white dark:group-hover:text-emerald-300">
                    {track.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{track.topics}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  {t.landing.trackExplore}
                  <ArrowRightIcon className="size-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}

            {/* Eighth tile closes the grid with the call to action */}
            <Link
              to={user ? '/learn' : '/register'}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#06382b] via-[#0b5241] to-[#0f766e] p-6 text-white shadow-lg shadow-emerald-950/15 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:from-[#072920] dark:via-[#0a3c32] dark:to-[#0f5b55]"
            >
              <div aria-hidden="true" className="bg-cb-grid pointer-events-none absolute inset-0 opacity-20" />
              <div className="relative">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
                  <DiagonalArrowIcon className="size-4" />
                </span>
                <h3 className="mt-5 text-base font-semibold">{t.landing.trackAllTitle}</h3>
                <p className="mt-2 text-sm leading-relaxed text-emerald-100/90">{t.landing.trackAllBody}</p>
              </div>
              <span className="relative mt-5 inline-flex items-center gap-1 text-xs font-semibold text-white">
                {t.landing.trackExplore}
                <ArrowRightIcon className="size-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Explainable Matching & Integrity Section */}
      <section id="matching" className="scroll-mt-20">
        <div className={CONTAINER}>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <SectionHeader
                eyebrow={t.landing.matchingEyebrow}
                title={t.landing.matchingTitle}
                subtitle={t.landing.matchingSubtitle}
              />

              <div className="mt-10 grid gap-5 sm:grid-cols-2">
                {t.landing.pillars.map((pillar, idx) => (
                  <div key={pillar.title} className={`${CARD} p-6`}>
                    <span className={`${ICON_CHIP} size-10`}>
                      <PillarIcon index={idx} />
                    </span>
                    <h3 className="mt-5 text-base font-semibold text-slate-950 dark:text-white">{pillar.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Explainable Match Formula Card */}
            <div className="lg:col-span-5">
              <div className={`${PANEL} p-6 sm:p-7`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={BADGE}>{t.landing.previewBadge}</span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">v1 · Deterministic</span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-slate-950 dark:text-white">{t.landing.previewTitle}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {t.landing.previewSubtitle}
                </p>

                <div className="mt-6 rounded-2xl border border-emerald-950/10 bg-[#f6fbf9] p-4 dark:border-emerald-400/15 dark:bg-[#061316]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                        {t.landing.previewSampleLabel}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {t.landing.previewSampleRole}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#0c3b2e] px-3 py-1 text-xs font-bold text-white dark:bg-emerald-400 dark:text-slate-950">
                      {t.landing.previewSampleScoreLabel}
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2 text-xs">
                    {t.landing.previewSampleBreakdown.map((row) => (
                      <li
                        key={row.skill}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-emerald-950/10 dark:bg-[#0b1f1d] dark:ring-emerald-400/15"
                      >
                        <span className="font-medium text-slate-900 dark:text-slate-100">{row.skill}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10">
                            {row.req}
                          </span>
                          <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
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
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section>
        <div className="mx-auto max-w-[1380px] px-4 pb-20 sm:px-8 lg:px-12 lg:pb-24">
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
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-emerald-950 shadow-xs transition hover:-translate-y-0.5 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {user ? t.landing.ctaPrimarySignedIn : t.landing.ctaBannerStudent}
                  <DiagonalArrowIcon className="size-4" />
                </Link>
                {!user && (
                  <Link
                    to="/register?type=recruiter"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/35 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {t.landing.ctaBannerRecruiter}
                    <ArrowRightIcon className="size-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* Landing design tokens: one surface, one badge, one icon chip and two buttons for every section. */
const CONTAINER = 'mx-auto max-w-[1380px] px-4 py-20 sm:px-8 lg:px-12 lg:py-24';
const CARD =
  'rounded-2xl border border-emerald-950/10 bg-white/90 shadow-[0_1px_2px_rgba(6,78,59,0.05)] dark:border-emerald-400/15 dark:bg-[#0b1f1d]/90 dark:shadow-none';
const CARD_INTERACTIVE =
  'transition hover:-translate-y-0.5 hover:border-emerald-600/30 hover:shadow-lg hover:shadow-emerald-950/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:hover:border-emerald-400/35 dark:hover:shadow-black/30';
const PANEL =
  'rounded-3xl border border-emerald-950/10 bg-gradient-to-br from-white via-white to-emerald-50/70 shadow-lg shadow-emerald-950/5 dark:border-emerald-400/15 dark:from-[#0b1f1d] dark:via-[#0b1f1d] dark:to-emerald-950/40 dark:shadow-black/30';
const BADGE =
  'inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-900/10 ring-inset dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-400/20';
const ICON_CHIP =
  'inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 ring-1 ring-emerald-900/10 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-400/20';
const BTN_BASE =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700';
const BTN_PRIMARY = `${BTN_BASE} bg-[#0c3b2e] text-white shadow-lg shadow-emerald-950/15 hover:bg-emerald-900 dark:bg-emerald-400 dark:text-slate-950 dark:shadow-emerald-500/20 dark:hover:bg-emerald-300`;
const BTN_SECONDARY = `${BTN_BASE} border border-emerald-900/15 bg-white text-emerald-950 shadow-xs hover:border-emerald-700/30 hover:bg-emerald-50 dark:border-emerald-400/25 dark:bg-transparent dark:text-emerald-100 dark:hover:bg-emerald-950/60`;

function SectionHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <div className="max-w-2xl">
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-800/15 bg-white/80 py-1 pr-3.5 pl-1.5 text-[11px] font-semibold tracking-wider text-emerald-900 uppercase shadow-xs dark:border-emerald-400/20 dark:bg-emerald-950/50 dark:text-emerald-200">
        <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950">
          <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" aria-hidden="true" />
        </span>
        {eyebrow}
      </div>
      <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">{title}</h2>
      <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">{subtitle}</p>
    </div>
  );
}

function CapIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <path d="M12 4L2.5 9 12 14l9.5-5L12 4z" strokeLinejoin="round" />
      <path d="M6.5 11.2V16c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.8" strokeLinejoin="round" />
    </svg>
  );
}

function BriefcaseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <rect x="3" y="7" width="18" height="13" rx="2.5" />
      <path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7M3 12.5h18" strokeLinejoin="round" />
    </svg>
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
