/** Local calendar date as 'YYYY-MM-DD'. */
export type LocalDate = string;

const pad = (n: number, width: number): string => String(n).padStart(width, '0');

/** Formats a Date using the local time zone. */
export function toLocalDate(d: Date): LocalDate {
  return `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`;
}

function toUtcMs(date: LocalDate): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

/** Adds whole days; uses UTC arithmetic so DST never shifts a day. */
export function addDays(date: LocalDate, n: number): LocalDate {
  const t = new Date(toUtcMs(date) + n * 86_400_000);
  return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1, 2)}-${pad(t.getUTCDate(), 2)}`;
}

/** Whole days from `from` to `to` (to - from). */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / 86_400_000);
}
