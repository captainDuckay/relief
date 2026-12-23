import { PowerBlocker, PowerChoice } from './models';

/** What happens by itself when nobody chooses; nothing while a program needs more time. */
export function countdownText(
  choice: PowerChoice | undefined,
  secondsLeft: number,
  waiting: boolean,
): string {
  if (!choice || waiting) return '';
  const unit = secondsLeft === 1 ? 'second' : 'seconds';
  return `Nothing chosen? ${choice.label} in ${secondsLeft} ${unit}.`;
}

/** Which programs still have something to finish, as a sentence. */
export function blockersText(programs: readonly PowerBlocker[]): string {
  const blockers = [...new Set(programs.map(({ name }) => name))];
  if (!blockers.length) return '';
  const names =
    blockers.length > 1
      ? `${blockers.slice(0, -1).join(', ')} and ${blockers[blockers.length - 1]}`
      : blockers[0];
  return `${names} ${blockers.length > 1 ? 'are' : 'is'} not finished. What is not saved will be lost.`;
}

/** What the programs say about it themselves. */
export const blockerReasons = (programs: readonly PowerBlocker[]): readonly string[] =>
  programs.flatMap(({ name, reason }) => (reason ? [`${name}: ${reason}`] : []));
