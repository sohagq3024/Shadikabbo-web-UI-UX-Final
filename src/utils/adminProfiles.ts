import type { MatrimonialProfile } from '../types';

const TZ = 'Asia/Dhaka';
const hasTime = (raw: string) => raw.length > 10;
const rawCreated = (p: MatrimonialProfile) => p.createdAt || p.registeredDate || '';
/** Legacy date-only values sort as Dhaka noon so they never read as a fake midnight time. */
export const profileTimestamp = (p: MatrimonialProfile): number => {
  const raw = rawCreated(p);
  const t = Date.parse(hasTime(raw) ? raw : raw ? `${raw}T12:00:00+06:00` : '');
  return Number.isFinite(t) ? t : 0;
};
export const dhakaDayKey = (t: number | Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
export const formatDhaka = (p: MatrimonialProfile) => {
  const t = profileTimestamp(p);
  if (!t) return { date: 'Unknown', time: '', weekday: '' };
  const d = new Date(t);
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric' }).format(d);
  const time = hasTime(rawCreated(p))
    ? new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).format(d)
    : '';
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'long' }).format(d);
  return { date, time, weekday };
};
export const sortNewest = (rows: MatrimonialProfile[]) =>
  [...rows].sort((a, b) => profileTimestamp(b) - profileTimestamp(a) || b.id.localeCompare(a.id));
export const dedupeProfiles = (rows: MatrimonialProfile[]) =>
  Array.from(new Map(rows.map((r) => [r.id, r])).values());

export const inDateRange = (p: MatrimonialProfile, start: string, end: string) => {
  if (!start && !end) return true;
  const t = profileTimestamp(p);
  if (!t) return false;
  const k = dhakaDayKey(t);
  return (!start || k >= start) && (!end || k <= end);
};
