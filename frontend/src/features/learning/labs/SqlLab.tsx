import { useId, useState } from 'react';
import { formatTemplate } from '../../../lib/i18n';
import { useLearnText } from '../text';
import { LabShell, labInputClass, labLabelClass } from './LabShell';
import { buildSql, runQuery, STUDENTS, type Comparison, type OrderBy, type QueryShape } from './sqlTable';

const DEPTS = [...new Set(STUDENTS.map((s) => s.dept))];

export default function SqlLab() {
  const text = useLearnText();
  const id = useId();
  const [query, setQuery] = useState<QueryShape>({ dept: 'CSE', yearOp: '>=', year: 3, orderBy: 'name' });
  const rows = runQuery(query);
  const kept = new Set(rows.map((r) => r.id));
  const removed = STUDENTS.filter((s) => !kept.has(s.id));
  const set = (patch: Partial<QueryShape>) => setQuery((q) => ({ ...q, ...patch }));

  return (
    <LabShell title={text.lab.sql.title} intro={text.lab.sql.intro} note={text.lab.sql.simulated}>
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor={`${id}-dept`} className={labLabelClass}>
              {text.lab.sql.dept}
            </label>
            <select
              id={`${id}-dept`}
              value={query.dept ?? ''}
              onChange={(e) => set({ dept: e.target.value || null })}
              className={labInputClass}
            >
              <option value="">{text.lab.sql.anyDept}</option>
              {DEPTS.map((d) => (
                <option key={d} value={d}>
                  dept = '{d}'
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-year`} className={labLabelClass}>
              {text.lab.sql.year}
            </label>
            <div className="flex gap-2">
              <select
                id={`${id}-year`}
                value={query.yearOp ?? ''}
                onChange={(e) => set({ yearOp: (e.target.value || null) as Comparison | null })}
                className={labInputClass}
              >
                <option value="">{text.lab.sql.anyYear}</option>
                <option value=">=">year &gt;=</option>
                <option value="=">year =</option>
                <option value="<=">year &lt;=</option>
              </select>
              <select
                aria-label={text.lab.sql.year}
                value={query.year}
                disabled={!query.yearOp}
                onChange={(e) => set({ year: Number(e.target.value) })}
                className={`${labInputClass} w-16 disabled:opacity-50`}
              >
                {[1, 2, 3, 4].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor={`${id}-order`} className={labLabelClass}>
              {text.lab.sql.order}
            </label>
            <select
              id={`${id}-order`}
              value={query.orderBy}
              onChange={(e) => set({ orderBy: e.target.value as OrderBy })}
              className={labInputClass}
            >
              <option value="none">{text.lab.sql.noOrder}</option>
              <option value="name">{text.lab.sql.byName}</option>
              <option value="year-desc-name">{text.lab.sql.byYearName}</option>
            </select>
          </div>
        </div>

        <pre className="overflow-x-auto rounded-xl bg-slate-950 px-4 py-3 text-sm leading-relaxed text-emerald-200 dark:bg-black/60">
          <code>{buildSql(query)}</code>
        </pre>

        <div>
          <p className="text-sm font-semibold" aria-live="polite">
            {formatTemplate(text.lab.sql.result, { n: rows.length })}
          </p>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white/80 dark:border-slate-700 dark:bg-slate-950/60">
            <table className="w-full text-sm">
              <thead className="text-left text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2">name</th>
                  <th className="px-3 py-2">dept</th>
                  <th className="px-3 py-2">year</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono dark:divide-slate-800">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-3 font-sans text-slate-500 dark:text-slate-400">
                      {text.lab.sql.noRows}
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.id} className="bg-emerald-50/60 dark:bg-emerald-950/20">
                      <td className="px-3 py-1.5 font-semibold">{row.name}</td>
                      <td className="px-3 py-1.5">{row.dept}</td>
                      <td className="px-3 py-1.5">{row.year}</td>
                    </tr>
                  ))
                )}
                {removed.map((row) => (
                  <tr key={row.id} className="text-slate-400 dark:text-slate-600">
                    <td className="px-3 py-1.5 line-through">{row.name}</td>
                    <td className="px-3 py-1.5 line-through">{row.dept}</td>
                    <td className="px-3 py-1.5">
                      <span className="line-through">{row.year}</span>{' '}
                      <span className="ml-1 font-sans text-[11px] no-underline">{text.lab.sql.removed}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </LabShell>
  );
}
