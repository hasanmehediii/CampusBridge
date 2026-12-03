import type { ReactNode } from 'react';
import { describeError } from '../api/errors';
import { useLanguage } from '../lib/i18n';

export function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/70 px-5 py-10 text-sm font-medium text-slate-600 shadow-xs dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-300"
    >
      <span
        aria-hidden="true"
        className="size-5 shrink-0 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-700 dark:border-slate-700 dark:border-t-emerald-400"
      />
      {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { lang, t } = useLanguage();
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50/90 p-5 text-red-900 shadow-xs dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-100"
    >
      <p className="font-medium">{describeError(error, lang)}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg border border-red-300 bg-white px-3.5 py-1.5 text-sm font-medium text-red-900 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-100 dark:hover:bg-red-900"
        >
          {t.common.tryAgain}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
      <p className="font-medium text-slate-900 dark:text-slate-100">{title}</p>
      {children && <div className="mt-2 text-sm text-slate-600 dark:text-slate-400">{children}</div>}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-500 transition-[width] duration-300 dark:from-emerald-400 dark:to-teal-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
