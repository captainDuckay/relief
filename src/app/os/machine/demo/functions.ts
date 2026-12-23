import { DisplayPlace } from '../../../../lib/relief';
import { DEMO_WAIT_MS } from './constants';
import { FieldText } from './models';

/** Takes as long as the real thing might. */
export const aMoment = (): Promise<void> => new Promise((done) => setTimeout(done, DEMO_WAIT_MS));

export const resizedPlaces = (
  places: readonly DisplayPlace[],
  id: string,
  size: { readonly width: number; readonly height: number },
): DisplayPlace[] => places.map((place) => (place.id === id ? { ...place, ...size } : place));

/** The displays in the order they were, from left to right with no room between them, standing on the same line. */
export function besideEachOther(places: readonly DisplayPlace[]): DisplayPlace[] {
  const tallest = Math.max(...places.map(({ height }) => height));
  let left = 0;
  const placed = new Map<string, DisplayPlace>();
  for (const place of [...places].sort((a, b) => a.x - b.x)) {
    placed.set(place.id, { ...place, x: left, y: tallest - place.height });
    left += place.width;
  }
  return places.map(({ id }) => placed.get(id)!);
}

/** A field after a key was typed in it; null for a key that does nothing there. */
export function afterKey({ value, start, end }: FieldText, key: string): FieldText | null {
  const put = (text: string, from = start): FieldText => {
    const caret = from + text.length;
    return { value: value.slice(0, from) + text + value.slice(end), start: caret, end: caret };
  };
  const goTo = (caret: number): FieldText => ({ value, start: caret, end: caret });
  const before = start - (Array.from(value.slice(0, start)).at(-1)?.length ?? 0);
  const after = end + (Array.from(value.slice(end))[0]?.length ?? 0);
  switch (key) {
    case 'Backspace':
      return put('', start === end ? before : start);
    case 'Enter':
      return put('\n');
    case 'ArrowLeft':
      return goTo(start === end ? before : start);
    case 'ArrowRight':
      return goTo(start === end ? after : end);
    default:
      return [...key].length === 1 ? put(key) : null;
  }
}
