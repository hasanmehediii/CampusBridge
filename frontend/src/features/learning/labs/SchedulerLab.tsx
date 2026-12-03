import { useId, useState } from 'react';
import { formatTemplate } from '../../../lib/i18n';
import { useLearnText } from '../text';
import { LabShell, labInputClass, labLabelClass } from './LabShell';
import { schedule, type Algorithm, type Job } from './scheduling';

const JOB_COLORS = [
  'bg-emerald-500 text-white dark:bg-emerald-500 dark:text-slate-950',
  'bg-teal-500 text-white dark:bg-teal-400 dark:text-slate-950',
  'bg-sky-500 text-white dark:bg-sky-400 dark:text-slate-950',
  'bg-violet-500 text-white dark:bg-violet-400 dark:text-slate-950',
  'bg-amber-500 text-slate-950 dark:bg-amber-400',
];
const IDS = ['A', 'B', 'C', 'D', 'E'];
const ALGORITHMS: Algorithm[] = ['FCFS', 'SJF', 'RR'];
const LESSON_JOBS: Job[] = [
  { id: 'A', arrival: 0, burst: 6 },
  { id: 'B', arrival: 0, burst: 2 },
  { id: 'C', arrival: 0, burst: 4 },
];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value) || 0));

export default function SchedulerLab() {
  const text = useLearnText();
  const id = useId();
  const [jobs, setJobs] = useState<Job[]>(LESSON_JOBS);
  const [algorithm, setAlgorithm] = useState<Algorithm>('FCFS');
  const [quantum, setQuantum] = useState(2);
  const result = schedule(jobs, algorithm, quantum);
  const end = result.slices.at(-1)?.end ?? 0;
  const names: Record<Algorithm, string> = {
    FCFS: text.lab.scheduler.fcfs,
    SJF: text.lab.scheduler.sjf,
    RR: text.lab.scheduler.rr,
  };
  const colorOf = (jobId: string) => JOB_COLORS[IDS.indexOf(jobId) % JOB_COLORS.length];
  const update = (index: number, field: 'arrival' | 'burst', value: number) =>
    setJobs((list) =>
      list.map((job, i) =>
        i === index ? { ...job, [field]: field === 'burst' ? clamp(value, 1, 20) : clamp(value, 0, 30) } : job,
      ),
    );
  const nextId = IDS.find((candidate) => !jobs.some((job) => job.id === candidate));
  const comparison = ALGORITHMS.map((a) => ({ algorithm: a, average: schedule(jobs, a, quantum).averageWaiting }));
  const maxAverage = Math.max(1, ...comparison.map((c) => c.average));

  return (
    <LabShell title={text.lab.scheduler.title} intro={text.lab.scheduler.intro}>
      <div className="space-y-5">
        <fieldset>
          <legend className={labLabelClass}>{text.lab.scheduler.algorithm}</legend>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {ALGORITHMS.map((a) => (
              <label
                key={a}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-emerald-700 ${
                  algorithm === a
                    ? 'border-emerald-700 bg-emerald-800 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-algorithm`}
                  value={a}
                  checked={algorithm === a}
                  onChange={() => setAlgorithm(a)}
                  className="sr-only"
                />
                <abbr title={names[a]} className="no-underline">
                  {a}
                </abbr>
              </label>
            ))}
            {algorithm === 'RR' && (
              <label className="ml-1 flex items-center gap-2 text-sm whitespace-nowrap text-slate-700 dark:text-slate-300">
                {text.lab.scheduler.quantum}
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={quantum}
                  onChange={(e) => setQuantum(clamp(Number(e.target.value), 1, 10))}
                  className={`${labInputClass} mt-0 w-16`}
                />
              </label>
            )}
          </div>
          <p className="mt-2 text-sm font-medium text-emerald-800 dark:text-emerald-300">{names[algorithm]}</p>
        </fieldset>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white/80 dark:border-slate-700 dark:bg-slate-950/60">
          <table className="w-full min-w-[28rem] text-sm">
            <thead className="text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2">{text.lab.scheduler.job}</th>
                <th className="px-3 py-2">{text.lab.scheduler.arrival}</th>
                <th className="px-3 py-2">{text.lab.scheduler.burst}</th>
                <th className="px-3 py-2 text-right">{text.lab.scheduler.waiting}</th>
                <th className="px-3 py-2 text-right">{text.lab.scheduler.turnaround}</th>
                <th className="px-3 py-2">
                  <span className="sr-only">{text.lab.scheduler.job}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {jobs.map((job, index) => (
                <tr key={job.id}>
                  <th scope="row" className="px-3 py-1.5">
                    <span className={`inline-flex size-7 items-center justify-center rounded-lg font-mono font-bold ${colorOf(job.id)}`}>
                      {job.id}
                    </span>
                  </th>
                  <td className="px-3 py-1.5">
                    <input
                      type="number"
                      min={0}
                      max={30}
                      aria-label={`${job.id} ${text.lab.scheduler.arrival}`}
                      value={job.arrival}
                      onChange={(e) => update(index, 'arrival', Number(e.target.value))}
                      className={`${labInputClass} mt-0 w-20`}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="number"
                      min={1}
                      max={20}
                      aria-label={`${job.id} ${text.lab.scheduler.burst}`}
                      value={job.burst}
                      onChange={(e) => update(index, 'burst', Number(e.target.value))}
                      className={`${labInputClass} mt-0 w-20`}
                    />
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{result.waiting[job.id]}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{result.turnaround[job.id]}</td>
                  <td className="px-3 py-1.5 text-right">
                    <button
                      type="button"
                      disabled={jobs.length <= 1}
                      onClick={() => setJobs((list) => list.filter((_, i) => i !== index))}
                      aria-label={formatTemplate(text.lab.scheduler.removeJob, { id: job.id })}
                      className="rounded-lg px-2 py-1 text-slate-500 transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-300"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-slate-200 font-semibold dark:border-slate-800">
              <tr>
                <td colSpan={3} className="px-3 py-2">
                  {nextId && (
                    <button
                      type="button"
                      onClick={() => setJobs((list) => [...list, { id: nextId, arrival: 0, burst: 3 }])}
                      className="rounded-full border border-emerald-300 bg-white px-3 py-1 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                    >
                      + {text.lab.scheduler.addJob}
                    </button>
                  )}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  <span className="sr-only">{text.lab.scheduler.average} </span>
                  {result.averageWaiting.toFixed(2)}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">{result.averageTurnaround.toFixed(2)}</td>
                <td className="px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400">{text.lab.scheduler.average}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <figure>
          <figcaption className={labLabelClass}>{text.lab.scheduler.gantt}</figcaption>
          <div className="mt-2 flex h-11 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950">
            {result.slices.map((slice) => (
              <div
                key={`${slice.id ?? 'idle'}-${slice.start}`}
                title={`${slice.id ?? text.lab.scheduler.idle}: ${slice.start}–${slice.end} ms`}
                style={{ width: `${((slice.end - slice.start) / Math.max(1, end)) * 100}%` }}
                className={`flex items-center justify-center border-r border-white/60 font-mono text-xs font-bold last:border-r-0 dark:border-slate-950/60 ${
                  slice.id
                    ? colorOf(slice.id)
                    : 'bg-[repeating-linear-gradient(45deg,transparent,transparent_4px,rgba(100,116,139,0.18)_4px,rgba(100,116,139,0.18)_8px)] text-slate-500'
                }`}
              >
                {slice.id ?? ''}
              </div>
            ))}
          </div>
          <div className="relative mt-1 h-4 font-mono text-[10px] text-slate-500 dark:text-slate-400">
            {[0, ...result.slices.map((s) => s.end)].map((t, i) => (
              <span
                key={`${t}-${i}`}
                className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
                style={{ left: `${(t / Math.max(1, end)) * 100}%` }}
              >
                {t}
              </span>
            ))}
          </div>
          <p className="sr-only">
            {result.slices.map((s) => `${s.id ?? text.lab.scheduler.idle} ${s.start}–${s.end}`).join(', ')}
          </p>
        </figure>

        <figure>
          <figcaption className={labLabelClass}>{text.lab.scheduler.compare}</figcaption>
          <ul className="mt-2 space-y-1.5">
            {comparison.map((c) => (
              <li key={c.algorithm} className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-2 text-sm">
                <span className="font-mono font-semibold">{c.algorithm}</span>
                <span className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <span
                    className={`block h-full rounded-full ${c.algorithm === algorithm ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-slate-400 dark:bg-slate-600'}`}
                    style={{ width: `${(c.average / maxAverage) * 100}%` }}
                  />
                </span>
                <span className="text-right font-mono tabular-nums">{c.average.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </figure>
      </div>
    </LabShell>
  );
}
