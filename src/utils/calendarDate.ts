/** SQL calendar dates can arrive as YYYY-MM-DD or midnight-ISO JSON. Never
 * shift the day through the browser's timezone when restoring a date input. */
export function calendarDate(value: unknown): string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value) ? value.slice(0, 10) : '';
}

export function adultAgeFromBirthDate(value: unknown, today = new Date()): number | null {
  const day = calendarDate(value);
  if (!day) return null;
  const birth = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(birth.getTime()) || birth.toISOString().slice(0, 10) !== day) return null;
  let age = today.getFullYear() - birth.getUTCFullYear();
  if (today.getMonth() < birth.getUTCMonth() ||
    (today.getMonth() === birth.getUTCMonth() && today.getDate() < birth.getUTCDate())) age--;
  return age >= 18 ? age : null;
}
