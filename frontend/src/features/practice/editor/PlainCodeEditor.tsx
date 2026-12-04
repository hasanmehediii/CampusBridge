import type { CodeEditorProps } from './CodeEditor';

/** Stand-in when the Monaco chunk cannot load: a monospace textarea with the same props. */
export default function PlainCodeEditor({ value, onChange, ariaLabel }: CodeEditorProps) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
      spellCheck={false}
      className="block h-80 w-full resize-y bg-slate-950 p-3 font-mono text-sm text-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-600"
    />
  );
}
