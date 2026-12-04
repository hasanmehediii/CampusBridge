import type { ReactNode } from 'react';

/** The green gradient page header with an eyebrow, a title, a subtitle and optional content below. */
export function PageHero({
  eyebrow,
  title,
  subtitle,
  width = '6xl',
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  width?: '5xl' | '6xl';
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-emerald-950/10 bg-gradient-to-br from-[#ebf7f3] via-[#f6fbf9] to-[#e4f3ee] dark:border-emerald-500/15 dark:from-[#061316] dark:via-[#07191a] dark:to-[#0a211e]">
      <div
        aria-hidden="true"
        className="bg-cb-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_60%_30%,black_30%,transparent_85%)]"
      />
      <div className={`relative mx-auto px-4 py-12 sm:px-6 sm:py-14 ${width === '5xl' ? 'max-w-5xl' : 'max-w-6xl'}`}>
        <header className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            {title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">{subtitle}</p>
        </header>
        {children}
      </div>
    </section>
  );
}
