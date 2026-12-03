import { useState } from 'react';
import { formatTemplate } from '../../../lib/i18n';
import { useLearnText } from '../text';
import { key, toggleWall, traceBfs, type Cell } from './bfs';
import { LabMessage, LabShell, StepControls, useStepper } from './LabShell';

const START: Cell = [0, 0];
const GOAL: Cell = [4, 5];
const INITIAL_GRID = ['..#...', '..#.#.', '....#.', '.##...', '...#..'];

export default function BfsLab() {
  const text = useLearnText();
  const [grid, setGrid] = useState<string[]>(INITIAL_GRID);

  return (
    <LabShell title={text.lab.bfs.title} intro={text.lab.bfs.intro}>
      <BfsSteps key={grid.join('|')} grid={grid} onToggle={(cell) => setGrid((g) => toggleWall(g, cell, [START, GOAL]))} />
    </LabShell>
  );
}

function BfsSteps({ grid, onToggle }: { grid: string[]; onToggle: (cell: Cell) => void }) {
  const text = useLearnText();
  const trace = traceBfs(grid, START, GOAL);
  const stepper = useStepper(trace.steps.length + 1, 600);
  const { step } = stepper;
  const finished = step > trace.steps.length;
  const shown = step === 0 ? null : trace.steps[Math.min(step, trace.steps.length) - 1];
  const done = new Set(trace.steps.slice(0, Math.min(step, trace.steps.length)).map((s) => key(s.current)));
  const queueCells: Cell[] = shown ? shown.queue : [START];
  const queued = new Set(queueCells.map(key));
  const path = new Set(finished ? trace.path.map(key) : []);
  const dist = shown?.dist ?? { [key(START)]: 0 };

  let message = `queue = [(${START[0]}, ${START[1]})]`;
  if (finished) {
    message =
      trace.distance >= 0
        ? formatTemplate(text.lab.bfs.reached, { d: trace.distance })
        : text.lab.bfs.unreachable;
  } else if (shown) {
    message = formatTemplate(text.lab.bfs.visiting, {
      r: shown.current[0],
      c: shown.current[1],
      d: dist[key(shown.current)] ?? 0,
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div
          role="grid"
          aria-label={text.lab.bfs.gridLabel}
          className="inline-grid shrink-0 gap-1 self-start rounded-2xl border border-slate-200 bg-white/80 p-2 dark:border-slate-700 dark:bg-slate-950/60"
          style={{ gridTemplateColumns: `repeat(${grid[0].length}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            [...row].map((ch, c) => {
              const k = `${r},${c}`;
              const isStart = r === START[0] && c === START[1];
              const isGoal = r === GOAL[0] && c === GOAL[1];
              const wall = ch === '#';
              const cls = wall
                ? 'bg-slate-700 text-slate-300 dark:bg-slate-600'
                : path.has(k)
                  ? 'bg-emerald-500 text-white dark:bg-emerald-500 dark:text-slate-950'
                  : current(shown, r, c)
                    ? 'bg-teal-500 text-white ring-2 ring-teal-300'
                    : queued.has(k)
                      ? 'bg-amber-200 text-amber-950 dark:bg-amber-700/70 dark:text-amber-50'
                      : done.has(k)
                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                        : 'bg-slate-50 text-slate-400 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-600 dark:hover:bg-slate-800';
              return (
                <button
                  key={k}
                  type="button"
                  role="gridcell"
                  aria-label={`${formatTemplate(text.lab.bfs.cell, { r, c })}${
                    isStart ? `, ${text.lab.bfs.legendStart}` : isGoal ? `, ${text.lab.bfs.legendGoal}` : wall ? `, ${text.lab.bfs.legendWall}` : ''
                  }`}
                  aria-pressed={wall}
                  disabled={isStart || isGoal}
                  onClick={() => onToggle([r, c])}
                  className={`flex size-9 items-center justify-center rounded-lg font-mono text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 sm:size-10 ${cls}`}
                >
                  {isStart ? 'S' : isGoal ? 'G' : wall ? '' : (dist[k] ?? '')}
                </button>
              );
            }),
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-400">{text.lab.bfs.queue}</p>
            <p className="mt-1 flex min-h-9 flex-wrap gap-1.5">
              {queueCells.length === 0 ? (
                <span className="text-sm text-slate-500 dark:text-slate-400">{text.lab.bfs.empty}</span>
              ) : (
                queueCells.map((cell) => (
                  <span
                    key={key(cell)}
                    className="rounded-lg bg-amber-100 px-2 py-1 font-mono text-xs font-semibold text-amber-950 dark:bg-amber-900/60 dark:text-amber-50"
                  >
                    ({cell[0]},{cell[1]})
                  </span>
                ))
              )}
            </p>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <Legend className="bg-slate-700" label={text.lab.bfs.legendWall} />
            <Legend className="bg-amber-200 dark:bg-amber-700/70" label={text.lab.bfs.legendQueued} />
            <Legend className="bg-emerald-100 dark:bg-emerald-950" label={text.lab.bfs.legendDone} />
            <Legend className="bg-emerald-500" label={text.lab.bfs.legendPath} />
          </ul>
        </div>
      </div>
      <LabMessage tone={finished ? (trace.distance >= 0 ? 'success' : 'warning') : 'neutral'}>{message}</LabMessage>
      <StepControls stepper={stepper} />
    </div>
  );
}

function current(shown: { current: Cell } | null, r: number, c: number) {
  return shown !== null && shown.current[0] === r && shown.current[1] === c;
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className={`size-3 rounded ${className}`} />
      {label}
    </li>
  );
}
