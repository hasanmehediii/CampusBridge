import { useId, useState } from 'react';
import { formatTemplate } from '../../../lib/i18n';
import { useLearnText } from '../text';
import { parseNumberList, traceFirstIndex } from './binarySearch';
import { LabMessage, LabShell, StepControls, labInputClass, labLabelClass, useStepper } from './LabShell';

export default function BinarySearchLab() {
  const text = useLearnText();
  const id = useId();
  const [valuesText, setValuesText] = useState('1, 3, 3, 3, 7, 9, 12, 15');
  const [targetText, setTargetText] = useState('3');
  const values = parseNumberList(valuesText);
  const target = /^-?\d{1,4}$/.test(targetText.trim()) ? Number(targetText.trim()) : null;

  return (
    <LabShell title={text.lab.binary.title} intro={text.lab.binary.intro}>
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <div>
          <label htmlFor={`${id}-values`} className={labLabelClass}>
            {text.lab.binary.values}
          </label>
          <input
            id={`${id}-values`}
            value={valuesText}
            onChange={(e) => setValuesText(e.target.value)}
            aria-invalid={values ? undefined : true}
            className={labInputClass}
          />
        </div>
        <div>
          <label htmlFor={`${id}-target`} className={labLabelClass}>
            {text.lab.binary.target}
          </label>
          <input
            id={`${id}-target`}
            inputMode="numeric"
            value={targetText}
            onChange={(e) => setTargetText(e.target.value)}
            aria-invalid={target === null ? true : undefined}
            className={labInputClass}
          />
        </div>
      </div>
      {values && target !== null ? (
        <BinarySearchSteps key={`${values.join(',')}|${target}`} values={values} target={target} />
      ) : (
        <p role="alert" className="mt-4 text-sm font-medium text-red-700 dark:text-red-300">
          {text.lab.invalid}
        </p>
      )}
    </LabShell>
  );
}

function BinarySearchSteps({ values, target }: { values: number[]; target: number }) {
  const text = useLearnText();
  const trace = traceFirstIndex(values, target);
  const stepper = useStepper(trace.steps.length + 1);
  const { step } = stepper;
  const finished = step > trace.steps.length;
  const current = step >= 1 && !finished ? trace.steps[step - 1] : null;
  const lo = current ? current.lo : finished ? trace.stop : 0;
  const hi = current ? current.hi : finished ? trace.stop : values.length;

  let message = `lo = 0, hi = ${values.length}`;
  if (current) {
    message =
      current.move === 'right'
        ? formatTemplate(text.lab.binary.right, { mid: current.mid, value: current.value, target, next: current.mid + 1 })
        : formatTemplate(text.lab.binary.left, { mid: current.mid, value: current.value, target });
  } else if (finished) {
    message = formatTemplate(trace.index >= 0 ? text.lab.binary.found : text.lab.binary.missing, {
      stop: trace.stop,
      target,
    });
  }

  return (
    <div className="mt-5 space-y-4">
      <ol className="flex flex-wrap gap-1.5" aria-label={text.lab.binary.values}>
        {values.map((value, index) => {
          const inRange = index >= lo && index < hi;
          const isMid = current?.mid === index;
          const isAnswer = finished && index === trace.index;
          return (
            <li
              key={index}
              className={`flex w-12 flex-col items-center rounded-xl border py-1.5 font-mono transition ${
                isAnswer
                  ? 'border-emerald-500 bg-emerald-100 text-emerald-950 ring-2 ring-emerald-500/40 dark:bg-emerald-900/60 dark:text-emerald-50'
                  : isMid
                    ? 'border-teal-500 bg-teal-100 text-teal-950 ring-2 ring-teal-500/40 dark:bg-teal-900/60 dark:text-teal-50'
                    : inRange
                      ? 'border-slate-300 bg-white text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100'
                      : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-600'
              }`}
            >
              <span className="text-[10px] text-slate-500 dark:text-slate-400">{index}</span>
              <span className="text-sm font-semibold">{value}</span>
              <span aria-hidden="true" className="h-3 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                {isMid ? 'mid' : index === lo && inRange ? 'lo' : ''}
              </span>
            </li>
          );
        })}
      </ol>
      <LabMessage tone={finished ? (trace.index >= 0 ? 'success' : 'warning') : 'neutral'}>{message}</LabMessage>
      <StepControls stepper={stepper} />
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {formatTemplate(text.lab.binary.comparisons, { n: trace.steps.length, size: values.length })}
      </p>
    </div>
  );
}
