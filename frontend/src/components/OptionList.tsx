/** How one option is shown. `correct` and `wrong` appear only after feedback, as in practice. */
export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';

const optionClass: Record<OptionState, string> = {
  correct: 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40',
  wrong: 'border-red-500 bg-red-50 dark:bg-red-950/40',
  selected: 'border-emerald-600 bg-white ring-1 ring-emerald-600 dark:bg-slate-900',
  idle: 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/20',
};

/** The test workspace tints the chosen option, because there is no feedback colour to follow. */
const softSelected = 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600 dark:bg-emerald-950/30';

/**
 * Radio options numbered 1–9 for {@link useAnswerKeys}. Put it inside a `<fieldset>` with a legend. Each option is
 * announced as `srPrefix(key): label`.
 */
export function OptionList({
  name,
  options,
  selected,
  onChoose,
  srPrefix,
  stateOf = (key) => (key === selected ? 'selected' : 'idle'),
  note,
  softSelection = false,
}: {
  name: string;
  options: readonly { key: string; label: string }[];
  selected: string | null;
  onChoose: (key: string) => void;
  srPrefix: (key: string) => string;
  stateOf?: (key: string) => OptionState;
  note?: (key: string) => string | null;
  softSelection?: boolean;
}) {
  return (
    <div className="mt-3 space-y-2">
      {options.map((option, index) => {
        const state = stateOf(option.key);
        const highlighted = selected === option.key || state === 'correct';
        const extra = note?.(option.key);
        return (
          <label
            key={option.key}
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-emerald-700 ${
              state === 'selected' && softSelection ? softSelected : optionClass[state]
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option.key}
              checked={selected === option.key}
              onChange={() => onChoose(option.key)}
              className="mt-1.5 accent-emerald-700"
            />
            <kbd
              aria-hidden="true"
              className={`inline-flex size-6 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold ${
                highlighted
                  ? 'border-emerald-600 bg-emerald-700 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                  : 'border-slate-300 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {index + 1}
            </kbd>
            <span className="pt-0.5">
              <span className="sr-only">{srPrefix(option.key)}: </span>
              {option.label}
              {extra && (
                <span className="ml-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">{extra}</span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
