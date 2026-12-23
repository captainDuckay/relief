import { ReliefNotification } from '../../../lib/relief';

export const withQueued = (
  queue: readonly ReliefNotification[],
  note: ReliefNotification,
  limit: number,
): readonly ReliefNotification[] => [note, ...queue].slice(0, limit);

export const withDismissed = (
  queue: readonly ReliefNotification[],
  id: string,
): readonly ReliefNotification[] => queue.filter((note) => note.id !== id);

/**
 * The history after a look at what is posted now: new notifications on top
 * with the time they came, ones already there in their latest words.
 */
export function withPosted(
  history: readonly ReliefNotification[],
  posted: readonly ReliefNotification[],
  isNew: (id: string) => boolean,
  time: string,
  limit: number,
): readonly ReliefNotification[] {
  const came = posted.filter(({ id }) => isNew(id)).map((note) => ({ ...note, time }));
  const known = history.map((past) => {
    const latest = posted.find(({ id }) => id === past.id);
    return latest ? { ...latest, time: past.time } : past;
  });
  return [...came, ...known].slice(0, limit);
}
