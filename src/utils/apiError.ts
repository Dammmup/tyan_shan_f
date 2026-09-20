/**
 * Server-side validation and business rules now carry messages the staff need
 * to read — "the shift cannot close, table 4 has an unpaid printed bill" is far
 * more useful than a generic error toast.
 */
export function apiMessage(error: unknown, fallback: string): string {
  const response = (error as { response?: { data?: unknown } })?.response;
  const data = response?.data as { message?: string | string[] } | undefined;
  const message = data?.message;
  if (Array.isArray(message)) return message.filter(Boolean).join('; ') || fallback;
  if (typeof message === 'string' && message.trim()) return message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
