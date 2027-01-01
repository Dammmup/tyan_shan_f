import i18n from '../i18n';

/** Format timestamps for staff UI. */

/**
 * Reports are aggregated in the restaurant's timezone, so timestamps have to be
 * rendered in it too. Left to the browser, a device set to another zone would
 * show a check as belonging to a different day than the report it appears in.
 */
const TIMEZONE_KEY = 'tyan-shan-timezone';

/** Remembered, so the first screen after a reload is right as well. */
let displayTimezone: string | undefined = localStorage.getItem(TIMEZONE_KEY) || undefined;

export function setDisplayTimezone(timezone: string): void {
  displayTimezone = timezone;
  localStorage.setItem(TIMEZONE_KEY, timezone);
}

export function getDisplayTimezone(): string | undefined {
  return displayTimezone;
}

const LOCALES: Record<string, string> = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' };

function locale(): string {
  return LOCALES[i18n.language] ?? LOCALES.ru;
}

/** Dates in figures look the same in Kazakh and Russian: 02.01, 14:05. */
function numericLocale(): string {
  return i18n.language === 'en' ? LOCALES.en : LOCALES.ru;
}

function toDate(value?: string | Date | null): Date | null {
  if (!value) return null;
  const d = typeof value === 'string' || value instanceof Date ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

export function formatDateTime(iso?: string | Date | null): string {
  const d = toDate(iso);
  if (!d) return '—';
  return d.toLocaleString(numericLocale(), {
    day: '2-digit',
    month: '2-digit',
    // Only a date of another year needs its year spelled out.
    ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
    hour: '2-digit',
    minute: '2-digit',
    ...(displayTimezone ? { timeZone: displayTimezone } : {}),
  });
}

export function formatTime(iso?: string | Date | null): string {
  const d = toDate(iso);
  if (!d) return '—';
  return d.toLocaleTimeString(numericLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    ...(displayTimezone ? { timeZone: displayTimezone } : {}),
  });
}

/** «среда, 2 января 2027 г., 14:05», for the header. */
export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat(locale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...(displayTimezone ? { timeZone: displayTimezone } : {}),
  }).format(date);
}

export function minutesSince(iso?: string | Date | null, now = Date.now()): number {
  const d = toDate(iso);
  return d ? Math.max(0, Math.floor((now - d.getTime()) / 60_000)) : 0;
}

export function formatElapsed(iso?: string | Date | null, now = Date.now()): string {
  if (!toDate(iso)) return '';
  const total = minutesSince(iso, now);
  if (total < 1) return i18n.t('time.justNow');
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (!hours) return i18n.t('time.minutes', { minutes });
  return minutes
    ? i18n.t('time.hoursMinutes', { hours, minutes })
    : i18n.t('time.hours', { hours });
}
