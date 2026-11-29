import { locale } from '../i18n';

/** Local calendar date as YYYY-MM-DD. */
export function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
  const date = fromDayKey(key);
  date.setDate(date.getDate() + days);
  return toDayKey(date);
}

/** Today's key, optionally shifted (dev mode day simulation). */
export function currentDayKey(offsetDays = 0, now = new Date()): string {
  return addDays(toDayKey(now), offsetDays);
}

export function formatDayShort(key: string): string {
  return fromDayKey(key).toLocaleDateString(locale(), { weekday: 'short' });
}
