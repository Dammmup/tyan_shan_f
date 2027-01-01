/**
 * An id for one action of one person. The server drops a repeat with the same
 * id, so a second tap or a resend after a lost answer does not act twice.
 *
 * `crypto.randomUUID` exists only on https pages, and in the cafe the site is
 * opened by a plain http address.
 */
export function newRequestId(): string {
  const part = () => Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${part()}${part()}`;
}
