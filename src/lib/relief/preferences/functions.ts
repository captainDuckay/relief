import { PaneSearchable } from './models';

/** Whether a pane answers a search: every word typed starts a word of its label or keywords. */
export function matchesSearch(pane: PaneSearchable, query: string): boolean {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = [pane.label, ...pane.keywords]
    .join(' ')
    .toLocaleLowerCase()
    .split(/[^\p{L}\p{N}]+/u);
  return words.every((w) => haystack.some((h) => h.startsWith(w)));
}

/** The index a key press moves to in a list of `count`, or -1 for a key that does not move. */
export function stepIndex(key: string, at: number, count: number): number {
  if (!count) return -1;
  switch (key) {
    case 'ArrowDown':
      return (at + 1) % count;
    case 'ArrowUp':
      return (at - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return -1;
  }
}
