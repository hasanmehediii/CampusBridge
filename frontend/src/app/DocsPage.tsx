import { Link } from 'react-router-dom';
import { useMe } from '../features/auth/api';
import { homeFor } from '../features/auth/types';
import { docsContent } from '../lib/docsContent';
import { useLanguage } from '../lib/i18n';

export function DocsPage() {
  const { lang, t } = useLanguage();
  const me = useMe();
  const user = me.data ?? null;
  const doc = docsContent[lang];

  return (
    <div className="overflow-x-clip">
      {/* Header Banner */}
      <section className="relative -mt-17 border-b border-emerald-950/10 bg-gradient-to-br from-[#ebf7f3] via-[#f6fbf9] to-[#e4f3ee] pt-28 pb-12 sm:pt-32 sm:pb-16 dark:border-emerald-500/15 dark:from-[#061316] dark:via-[#07191a] dark:to-[#0a211e]">
        <div
          aria-hidden="true"
          className="bg-cb-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_85%)]"
        />
        <div className="relative mx-auto max-w-[1380px] px-4 sm:px-8 lg:px-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-800/15 bg-white/85 px-3.5 py-1 text-xs font-semibold tracking-wider text-emerald-900 uppercase shadow-xs dark:border-emerald-400/20 dark:bg-slate-900/80 dark:text-emerald-200">
            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            {doc.eyebrow}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            {doc.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            {doc.subtitle}
          </p>

          {/* Section Jump Pills */}
          <nav aria-label="Documentation sections" className="mt-8 flex flex-wrap gap-2">
            {doc.toc.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="rounded-full border border-emerald-900/15 bg-white/90 px-4 py-1.5 text-xs font-semibold text-emerald-900 shadow-xs transition hover:border-emerald-500/40 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900/90 dark:text-emerald-200 dark:hover:bg-emerald-950"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-[1380px] space-y-16 px-4 py-12 sm:px-8 lg:px-12 lg:py-16">
        {/* 1. Overview & Journeys */}
        <section id="overview" className="scroll-mt-24">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {doc.overview.heading}
          </h2>
          <p className="mt-3 max-w-4xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {doc.overview.lead}
          </p>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-white via-emerald-50/40 to-teal-50/60 p-6 shadow-xs sm:p-7 dark:border-emerald-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30">
              <h3 className="text-lg font-bold text-emerald-900 dark:text-emerald-300">
                {doc.overview.studentJourneyTitle}
              </h3>
              <ol className="mt-4 space-y-3">
                {doc.overview.studentJourney.map((step, i) => (
                  <li key={step} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
                    <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-[11px] font-bold text-white dark:bg-emerald-500 dark:text-slate-950">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-3xl border border-teal-200/80 bg-gradient-to-br from-white via-teal-50/35 to-cyan-50/55 p-6 shadow-xs sm:p-7 dark:border-teal-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/30">
              <h3 className="text-lg font-bold text-teal-900 dark:text-teal-300">
                {doc.overview.recruiterJourneyTitle}
              </h3>
              <ol className="mt-4 space-y-3">
                {doc.overview.recruiterJourney.map((step, i) => (
                  <li key={step} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
                    <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[11px] font-bold text-white dark:bg-teal-400 dark:text-slate-950">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 2. System Architecture & Tech Stack */}
        <section id="architecture" className="scroll-mt-24">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {doc.architecture.heading}
          </h2>
          <p className="mt-3 max-w-4xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {doc.architecture.lead}
          </p>

          {/* Visual 4-Layer Architecture Diagram */}
          <div className="mt-8 rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-8 dark:border-emerald-500/15 dark:bg-slate-900">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
              {doc.architecture.diagramTitle}
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {doc.architecture.diagramNodes.map((node, idx) => (
                <div
                  key={node.layer}
                  className="relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-950/70"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                        {node.layer}
                      </span>
                      <span className="font-mono text-xs text-slate-400">0{idx + 1}</span>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-slate-950 dark:text-white">{node.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{node.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stack Cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {doc.architecture.stack.map((item) => (
              <div
                key={item.name}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                  {item.name}
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-950 dark:text-white">{item.value}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{item.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Modular Monolith Packages */}
        <section id="modules" className="scroll-mt-24">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {doc.modules.heading}
          </h2>
          <p className="mt-3 max-w-4xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {doc.modules.lead}
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {doc.modules.items.map((mod) => (
              <div
                key={mod.pkg}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
              >
                <code className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  com.campusbridge.{mod.pkg}
                </code>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{mod.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Core Features & Rules */}
        <section id="features" className="scroll-mt-24">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {doc.features.heading}
          </h2>
          <p className="mt-3 max-w-4xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {doc.features.lead}
          </p>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {doc.features.cards.map((card) => (
              <div
                key={card.title}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="inline-flex rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {card.badge}
                </span>
                <h3 className="mt-3 text-lg font-bold text-slate-950 dark:text-white">{card.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {card.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Match Formula Highlight */}
          <div className="mt-8 rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/60 p-6 shadow-xs sm:p-8 dark:border-emerald-900/60 dark:from-emerald-950/30 dark:via-slate-900 dark:to-teal-950/25">
            <h3 className="text-base font-bold text-slate-950 dark:text-white">{doc.features.formulaHeading}</h3>
            <pre className="mt-4 overflow-x-auto rounded-2xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-200 sm:text-sm dark:bg-black/70 dark:ring-1 dark:ring-slate-800">
              {doc.features.formulaCode}
            </pre>
            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {doc.features.formulaNote}
            </p>
          </div>
        </section>

        {/* 5. Future Plans (P1) */}
        <section id="future" className="scroll-mt-24">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {doc.future.heading}
          </h2>
          <p className="mt-3 max-w-4xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {doc.future.lead}
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {doc.future.items.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200 dark:bg-teal-950 dark:text-teal-300 dark:ring-teal-800">
                  {item.tag}
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-950 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom quick navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-200/80 bg-white p-6 shadow-xs dark:border-emerald-900/60 dark:bg-slate-900">
          <Link to="/" className="text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-300">
            ← {t.common.backToHome}
          </Link>
          <div className="flex flex-wrap gap-3">
            {user ? (
              <Link
                to={homeFor(user.role)}
                className="rounded-full bg-emerald-800 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
              >
                {t.landing.ctaPrimarySignedIn}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t.common.signIn}
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-emerald-800 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                >
                  {t.common.register}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
