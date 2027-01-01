/** No look-alikes such as 0 and O, l and 1: people read these aloud. */
const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function randomPassword(length = 12): string {
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (n) => LETTERS[n % LETTERS.length]).join('');
}
