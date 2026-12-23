import { FONT_METRICS } from '../core/constants';
import { drawText, measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import {
  KEY_GAP_TILES,
  KEY_PICTURES,
  MIN_KEY_HEIGHT_TILES,
  SCREEN_LAYOUTS,
  WIDEST_KEY,
} from './constants';
import { KeyFace, KeySize, ScreenKey, ScreenLayout } from './models';
import { KeyboardLayer, ShiftState } from './types';

const KEY_RADIUS = 3;
const FOCUS_INSET = 2;

/** The keyboard for a layout, by its id; English when the layout is not known. */
export const screenLayout = (id: string): ScreenLayout =>
  SCREEN_LAYOUTS[id] ?? SCREEN_LAYOUTS['us']!;

/** Once for the next letter, twice to lock it, a third time to let go. */
export const nextShift = (shift: ShiftState): ShiftState =>
  shift === 'off' ? 'once' : shift === 'once' ? 'locked' : 'off';

const character = (key: string): ScreenKey => ({
  id: key,
  label: key,
  action: 'type',
  key,
  text: key,
  halves: 2,
});

const named = (key: string, label: string, face: Partial<ScreenKey>): ScreenKey => ({
  id: key,
  label,
  action: 'type',
  key,
  text: '',
  halves: 2,
  ...face,
});

const arrow = (key: string, label: string, text: string): ScreenKey =>
  named(key, label, { text, repeats: true });

const shiftLabels: Readonly<Record<ShiftState, string>> = {
  off: 'Shift',
  once: 'Shift, for one letter',
  locked: 'Shift, locked',
};

function shiftKey(layer: KeyboardLayer, shift: ShiftState): ScreenKey {
  const face =
    layer === 'letters'
      ? { label: shiftLabels[shift], text: shift === 'locked' ? '⇧ •' : '⇧' }
      : { label: 'More signs', text: '[{<' };
  return { id: 'shift', action: 'shift', key: '', halves: 3, down: shift !== 'off', ...face };
}

const layerKey = (layer: KeyboardLayer): ScreenKey => ({
  id: 'layer',
  action: 'layer',
  key: '',
  halves: 3,
  ...(layer === 'letters'
    ? { label: 'Numbers and signs', text: '123' }
    : { label: 'Letters', text: 'abc' }),
});

/** The four rows of keys; every row is as wide as the others. */
export function keyRows(
  layout: ScreenLayout,
  layer: KeyboardLayer,
  shift: ShiftState,
): readonly (readonly ScreenKey[])[] {
  const shifted = shift !== 'off';
  const isLetters = layer === 'letters';
  const signs = shifted ? layout.moreSigns : layout.signs;
  const shown = isLetters
    ? layout.letters.map((row) => (shifted ? row.toUpperCase() : row))
    : signs;
  const marks = isLetters && shifted ? layout.shiftedMarks : layout.marks;
  const [first, second, third] = shown.map((row) => [...row].map(character));
  const total = 2 * first.length + 3;
  return [
    [...first, named('Backspace', 'Backspace', { picture: 'backspace', halves: 3, repeats: true })],
    [...second, named('Enter', 'Enter', { picture: 'enter', halves: total - 2 * second.length })],
    [
      shiftKey(layer, shift),
      ...third,
      ...[...marks].map((mark) => ({ ...character(mark), id: `mark ${mark}` })),
    ],
    [
      layerKey(layer),
      {
        id: 'hide',
        label: 'Hide the keyboard',
        action: 'hide',
        key: '',
        text: '',
        picture: 'hide',
        halves: 3,
      },
      named(' ', 'Space', { halves: total - 14 }),
      arrow('ArrowLeft', 'Left', '←'),
      arrow('ArrowUp', 'Up', '↑'),
      arrow('ArrowDown', 'Down', '↓'),
      arrow('ArrowRight', 'Right', '→'),
    ],
  ];
}

/** Keys as large as fit in `width` tiles, each at least `finger` tiles high. */
export function keySize(width: number, layout: ScreenLayout, finger: number): KeySize {
  const height = Math.max(MIN_KEY_HEIGHT_TILES, finger);
  const halves = 2 * layout.letters[0].length + 3;
  const half = Math.floor((width + KEY_GAP_TILES) / halves);
  return { half: Math.min(half, Math.floor((height * WIDEST_KEY) / 2)), height };
}

/** One key: a frame with its letter; filled while it is down. */
export function drawKey({ key, width, height, pressed, focusVisible }: KeyFace): Bitmap {
  const bitmap = new Bitmap(width, height);
  const filled = pressed || !!key.down;
  if (filled) bitmap.fillRound(0, 0, width, height, KEY_RADIUS);
  else bitmap.frameRound(0, 0, width, height, KEY_RADIUS);
  if (focusVisible) {
    bitmap.frameRound(
      FOCUS_INSET,
      FOCUS_INSET,
      width - 2 * FOCUS_INSET,
      height - 2 * FOCUS_INSET,
      KEY_RADIUS - 1,
      1,
      filled ? 0 : 1,
    );
  }
  if (key.picture) {
    const picture = Bitmap.fromRows(KEY_PICTURES[key.picture]);
    const [x, y] = [width - picture.width, height - picture.height].map((room) =>
      Math.floor(room / 2),
    );
    bitmap.blit(picture, x, y, filled ? 'clear' : 'or');
  } else {
    drawText(
      bitmap,
      key.text,
      Math.floor((width - measureText(key.text)) / 2),
      Math.floor((height - FONT_METRICS.ascent) / 2),
      { ink: filled ? 0 : 1 },
    );
  }
  return bitmap;
}
