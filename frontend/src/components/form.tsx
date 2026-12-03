import {
  useId,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { ApiError, describeError } from '../api/errors';
import { translations, type Language } from '../lib/translations';

/** The server's message for one field, if the error is a validation error that names it. */
export function fieldError(error: unknown, field: string): string | undefined {
  if (error instanceof ApiError) {
    return error.fieldErrors.find((f) => f.field === field)?.message;
  }
  return undefined;
}

/** The form-level message: the server message for business errors, a generic one otherwise. */
export function formError(error: unknown, lang: Language = 'en'): string | null {
  if (!error) {
    return null;
  }
  if (error instanceof ApiError && error.code === 'VALIDATION_FAILED') {
    return translations[lang].common.checkFields;
  }
  if (error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 403) {
    return error.message;
  }
  return describeError(error, lang);
}

const inputClass =
  'mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 shadow-xs transition placeholder:text-slate-400 focus-visible:border-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 aria-invalid:border-red-500 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-50 dark:placeholder:text-slate-500 dark:focus-visible:border-emerald-400 dark:focus-visible:outline-emerald-400';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  prefix?: string;
  endAdornment?: ReactNode;
}

export function TextField({
  label,
  error,
  hint,
  prefix,
  endAdornment,
  className = '',
  ...props
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-800 dark:text-slate-200">
        {label}
      </label>
      {prefix ? (
        <div
          className={`mt-1.5 flex w-full overflow-hidden rounded-xl border bg-white shadow-xs transition focus-within:border-emerald-700 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-emerald-700 dark:bg-slate-950/70 dark:focus-within:border-emerald-400 dark:focus-within:outline-emerald-400 ${
            error ? 'border-red-500 dark:border-red-500' : 'border-slate-300 dark:border-slate-700'
          }`}
        >
          <span
            aria-hidden="true"
            className="inline-flex shrink-0 items-center border-r border-slate-200 bg-slate-100/80 px-3 font-mono text-xs text-slate-600 select-none sm:text-[13px] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
          >
            {prefix}
          </span>
          <input
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:outline-none dark:text-slate-50 dark:placeholder:text-slate-500 ${className}`}
            {...props}
          />
        </div>
      ) : (
        <div className="relative">
          <input
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`${inputClass} ${endAdornment ? 'pr-11' : ''} ${className}`}
            {...props}
          />
          {endAdornment && (
            <div className="absolute inset-y-0 right-1.5 mt-1.5 flex items-center">{endAdornment}</div>
          )}
        </div>
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextAreaField({ label, error, className = '', ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-800 dark:text-slate-200">
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass} ${className}`}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export function SelectField({
  label,
  error,
  hint,
  children,
  ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <select id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={inputClass} {...props}>
        {children}
      </select>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }
  return (
    <p
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-900 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-100"
    >
      {message}
    </p>
  );
}

type Variant = 'primary' | 'secondary' | 'danger';

const variants: Record<Variant, string> = {
  primary:
    'bg-emerald-800 text-white shadow-xs hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400',
  secondary:
    'border border-slate-300 bg-white text-slate-800 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
  danger: 'bg-red-600 text-white shadow-xs hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500',
};

export function Button({
  variant = 'primary',
  busy = false,
  className = '',
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const badgeTones = {
  neutral: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700',
  success:
    'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:ring-emerald-800/70',
  warning:
    'bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:ring-amber-800/70',
  danger:
    'bg-red-50 text-red-800 ring-1 ring-inset ring-red-200 dark:bg-red-950/70 dark:text-red-200 dark:ring-red-800/70',
  info: 'bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-200 dark:ring-indigo-800/70',
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeTones[tone]}`}>
      {children}
    </span>
  );
}

/**
 * A button that asks for confirmation inline before a consequential action, instead of a modal dialog.
 * Keyboard users get the same two steps; focus stays on the confirm button.
 */
export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  busy = false,
  variant = 'secondary',
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  busy?: boolean;
  variant?: Variant;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button variant={variant} busy={busy} onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        variant="danger"
        busy={busy}
        autoFocus
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </Button>
      <Button variant="secondary" onClick={() => setAsking(false)}>
        Cancel
      </Button>
    </span>
  );
}
