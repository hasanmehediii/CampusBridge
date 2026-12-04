import type { CodeEditorProps } from './CodeEditor';

/** Stand-in when the Monaco chunk cannot load: a monospace textarea with the same props. */
export default function PlainCodeEditor({ value, onChange, ariaLabel }: CodeEditorProps) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
      spellCheck={false}
      className="block h-72 w-full resize-y bg-white p-4 font-mono text-sm text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-600 sm:h-80 dark:bg-slate-950 dark:text-emerald-100"
    />
  );
}
