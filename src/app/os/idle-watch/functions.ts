import { Blocker } from '../machine/models';

/** How long until the screen goes dark, in milliseconds; null when it never does. */
export const timeLeft = (
  lastUsed: number,
  now: number,
  minutes: number,
  minuteMs: number,
): number | null => (minutes > 0 ? Math.max(0, lastUsed + minutes * minuteMs - now) : null);

/** "Web keeps the screen on.", or an empty text when nothing does. */
export function awakeLine(awake: readonly Blocker[]): string {
  const names = [...new Set(awake.map(({ name }) => name))];
  if (!names.length) return '';
  if (names.length === 1) return `${names[0]} keeps the screen on.`;
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)} keep the screen on.`;
}
