import { useEffect, useState, type ReactNode } from 'react';
import { formatTemplate } from '../../../lib/i18n';
import { useLearnText } from '../text';

/** Frame shared by every lab: title, intro and the "simulated in your browser" note. */
export function LabShell({
  title,
  intro,
  note,
  children,
}: {
  title: string;
  intro: string;
  note?: string;
  children: ReactNode;
}) {
  const text = useLearnText();
  return (
    <section
      aria-label={title}
      className="relative overflow-hidden rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-white via-emerald-50/40 to-teal-50/70 p-5 shadow-lg shadow-emerald-950/5 sm:p-6 dark:border-emerald-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 dark:shadow-black/40"
    >
      <div aria-hidden="true" className="bg-cb-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            {text.lab.eyebrow}
          </span>
        </div>
        <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-950 dark:text-white">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{intro}</p>
        <div className="mt-5">{children}</div>
        <p role="note" className="mt-5 border-t border-emerald-900/10 pt-3 text-xs text-slate-500 dark:border-emerald-400/10 dark:text-slate-400">
          {note ?? text.lab.note}
        </p>
      </div>
    </section>
  );
}

const controlClass =
  'inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800';
const primaryClass =
  'inline-flex items-center justify-center rounded-full bg-emerald-800 px-3.5 py-1.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400';

/** Step position for a lab with `total` steps. Step 0 is the starting state; Play advances one step per interval. */
export function useStepper(total: number, intervalMs = 900) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const current = Math.min(step, total);
  const running = playing && current < total;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setStep((s) => Math.min(s + 1, total)), intervalMs);
    return () => window.clearTimeout(timer);
  }, [running, current, total, intervalMs]);

  return {
    step: current,
    total,
    playing: running,
    back: () => {
      setPlaying(false);
      setStep((s) => Math.max(0, Math.min(s, total) - 1));
    },
    forward: () => {
      setPlaying(false);
      setStep((s) => Math.min(total, s + 1));
    },
    reset: () => {
      setPlaying(false);
      setStep(0);
    },
    toggle: () => {
      if (running) {
        setPlaying(false);
        return;
      }
      if (current >= total) {
        setStep(0);
      }
      setPlaying(true);
    },
  };
}

export type Stepper = ReturnType<typeof useStepper>;

export function StepControls({ stepper }: { stepper: Stepper }) {
  const text = useLearnText();
  const { step, total, playing } = stepper;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={controlClass} onClick={stepper.back} disabled={step === 0}>
        ← {text.lab.back}
      </button>
      <button type="button" className={primaryClass} onClick={stepper.forward} disabled={step >= total}>
        {step === 0 ? text.lab.start : text.lab.forward} →
      </button>
      <button type="button" className={controlClass} onClick={stepper.toggle} disabled={total === 0} aria-pressed={playing}>
        {playing ? text.lab.pause : text.lab.play}
      </button>
      <button type="button" className={controlClass} onClick={stepper.reset} disabled={step === 0}>
        {text.lab.reset}
      </button>
      <span aria-live="polite" className="ml-auto text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
        {formatTemplate(text.lab.step, { n: step, total })}
      </span>
    </div>
  );
}

export const labInputClass =
  'mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-950 shadow-xs transition focus-visible:border-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 aria-invalid:border-red-500 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-50';

export const labLabelClass = 'block text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-400';

export function LabMessage({ tone = 'neutral', children }: { tone?: 'neutral' | 'success' | 'warning'; children: ReactNode }) {
  const tones = {
    neutral: 'border-slate-200 bg-white/80 text-slate-800 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100',
    success: 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100',
    warning: 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100',
  } as const;
  return (
    <p aria-live="polite" className={`rounded-xl border px-4 py-2.5 font-mono text-sm ${tones[tone]}`}>
      {children}
    </p>
  );
}
