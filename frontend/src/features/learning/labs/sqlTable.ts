/** The fictional `students` table from the SQL lessons. The lab filters it in the browser; no SQL is executed. */
export interface StudentRow {
  id: number;
  name: string;
  dept: string;
  year: number;
}

export const STUDENTS: readonly StudentRow[] = [
  { id: 1, name: 'Ayesha', dept: 'CSE', year: 3 },
  { id: 2, name: 'Rafi', dept: 'CSE', year: 4 },
  { id: 3, name: 'Nusrat', dept: 'EEE', year: 3 },
  { id: 4, name: 'Tanvir', dept: 'CSE', year: 2 },
  { id: 5, name: 'Mitu', dept: 'BBA', year: 1 },
];

export type Comparison = '>=' | '=' | '<=';
export type OrderBy = 'none' | 'name' | 'year-desc-name';

export interface QueryShape {
  dept: string | null;
  yearOp: Comparison | null;
  year: number;
  orderBy: OrderBy;
}

export function buildSql(q: QueryShape): string {
  const where: string[] = [];
  if (q.dept) where.push(`dept = '${q.dept}'`);
  if (q.yearOp) where.push(`year ${q.yearOp} ${q.year}`);
  const order = q.orderBy === 'name' ? 'ORDER BY name' : q.orderBy === 'year-desc-name' ? 'ORDER BY year DESC, name' : '';
  return ['SELECT name, dept, year', 'FROM students', where.length ? `WHERE ${where.join(' AND ')}` : '', order]
    .filter(Boolean)
    .join('\n') + ';';
}

/** Evaluates the query shape over the lesson table. Rows keep id order when there is no ORDER BY. */
export function runQuery(q: QueryShape, rows: readonly StudentRow[] = STUDENTS): StudentRow[] {
  const kept = rows.filter((row) => {
    if (q.dept && row.dept !== q.dept) return false;
    if (q.yearOp === '>=' && !(row.year >= q.year)) return false;
    if (q.yearOp === '=' && row.year !== q.year) return false;
    if (q.yearOp === '<=' && !(row.year <= q.year)) return false;
    return true;
  });
  if (q.orderBy === 'name') return [...kept].sort((a, b) => a.name.localeCompare(b.name));
  if (q.orderBy === 'year-desc-name') return [...kept].sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));
  return kept;
}
