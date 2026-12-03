/** Display helpers. The API sends UTC ISO timestamps; everything is shown in the viewer's local time. */

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const numberFormat = new Intl.NumberFormat('en-US');

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** Whole days from `now` until `iso`, rounded up; negative once the moment has passed. */
export function daysUntil(iso: string, now: Date = new Date()): number {
  return Math.ceil((new Date(iso).getTime() - now.getTime()) / 86_400_000);
}

export function deadlineLabel(iso: string, now: Date = new Date()): string {
  const days = daysUntil(iso, now);
  if (days < 0) {
    return 'Deadline passed';
  }
  if (days <= 1) {
    return 'Closes within a day';
  }
  return `Closes in ${days} days`;
}

/** Salaries are whole BDT per month. */
export function formatSalary(min: number | null, max: number | null): string | null {
  if (min === null && max === null) {
    return null;
  }
  if (min !== null && max !== null) {
    return min === max
      ? `BDT ${numberFormat.format(min)} / month`
      : `BDT ${numberFormat.format(min)}–${numberFormat.format(max)} / month`;
  }
  return min !== null ? `From BDT ${numberFormat.format(min)} / month` : `Up to BDT ${numberFormat.format(max ?? 0)} / month`;
}

/** `FULL_TIME` → `Full time`. */
export function enumLabel(value: string): string {
  const text = value.replaceAll('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Value for an `<input type="datetime-local">` showing an ISO instant in local time. */
export function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** ISO UTC instant from an `<input type="datetime-local">` value, or null when empty or invalid. */
export function fromLocalInputValue(value: string): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
