import type { AxiosError } from 'axios';
import i18n from '../i18n';

/**
 * Server-side validation and business rules carry messages the staff need to
 * read — "the shift cannot close, table 4 has an unpaid printed bill" is far
 * more useful than a generic error toast. With no answer at all, say that the
 * connection is gone: that is something the person can fix.
 */
export function apiMessage(error: unknown, fallback = i18n.t('app.error')): string {
  const failed = error as AxiosError<{ message?: string | string[] }> | undefined;
  const message = failed?.response?.data?.message;
  if (Array.isArray(message)) return message.filter(Boolean).join('; ') || fallback;
  if (typeof message === 'string' && message.trim()) return message;
  if (failed?.isAxiosError && !failed.response) return i18n.t('app.noConnection');
  return fallback;
}

/** The machine-readable reason of a refusal, when the server gives one. */
export function apiCode(error: unknown): string | undefined {
  return (error as AxiosError<{ code?: string }> | undefined)?.response?.data?.code;
}

export function isConflict(error: unknown): boolean {
  return (error as AxiosError | undefined)?.response?.status === 409;
}
