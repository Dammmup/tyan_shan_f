/** Format timestamps for staff UI. */

/**
 * Reports are aggregated in the restaurant's timezone, so timestamps have to be
 * rendered in it too. Left to the browser, a device set to another zone would
 * show a check as belonging to a different day than the report it appears in.
 */
let displayTimezone: string | undefined;

export function setDisplayTimezone(timezone?: string | null): void {
  displayTimezone = timezone || undefined;
}

export function getDisplayTimezone(): string | undefined {
  return displayTimezone;
}

function toDate(value?: string | Date | null): Date | null {
  if (!value) return null;
  const d = typeof value === 'string' || value instanceof Date ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

export function formatDateTime(iso?: string | Date | null): string {
  const d = toDate(iso);
  if (!d) return '—';
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    ...(displayTimezone ? { timeZone: displayTimezone } : {}),
  });
}

export function formatTime(iso?: string | Date | null): string {
  const d = toDate(iso);
  if (!d) return '—';
  return d.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    ...(displayTimezone ? { timeZone: displayTimezone } : {}),
  });
}

export function formatElapsed(iso?: string | Date | null, now = Date.now()): string {
  const d = toDate(iso);
  if (!d) return '';
  const mins = Math.max(0, Math.floor((now - d.getTime()) / 60_000));
  if (mins < 1) return 'только что';
  if (mins < 60) return `${mins} мин`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}
