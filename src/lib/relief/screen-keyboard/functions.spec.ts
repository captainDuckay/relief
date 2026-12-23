import { SCREEN_LAYOUTS } from './constants';
import { drawKey, keyRows, keySize, nextShift, screenLayout } from './functions';
import { ScreenKey, ScreenLayout } from './models';

const layouts = Object.entries(SCREEN_LAYOUTS) as [string, ScreenLayout][];
const width = (row: readonly ScreenKey[]) => row.reduce((sum, { halves }) => sum + halves, 0);
const typed = (rows: readonly (readonly ScreenKey[])[]) =>
  rows.flat().filter(({ action }) => action === 'type');

describe('keyRows', () => {
  it.each(layouts)('makes every row of %s as wide as the others', (_, layout) => {
    for (const layer of ['letters', 'signs'] as const) {
      for (const shift of ['off', 'once'] as const) {
        const rows = keyRows(layout, layer, shift);
        expect(new Set(rows.map(width)).size).toBe(1);
      }
    }
  });

  it.each(layouts)('has every printable character of ASCII on %s', (_, layout) => {
    const keys = new Set(
      (['letters', 'signs'] as const).flatMap((layer) =>
        (['off', 'once'] as const).flatMap((shift) =>
          typed(keyRows(layout, layer, shift)).map(({ key }) => key),
        ),
      ),
    );
    const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
    expect(ascii.filter((char) => !keys.has(char))).toEqual([]);
  });

  it.each(layouts)('gives every key of %s its own id', (_, layout) => {
    for (const layer of ['letters', 'signs'] as const) {
      const ids = keyRows(layout, layer, 'off')
        .flat()
        .map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('writes capitals and other marks with Shift', () => {
    const keys = typed(keyRows(screenLayout('dk'), 'letters', 'once')).map(({ key }) => key);
    expect(keys).toEqual(expect.arrayContaining(['Å', 'Æ', 'Ø', ';', '_']));
    expect(keys).not.toContain('a');
  });
});

describe('screenLayout', () => {
  it('has the letters of the layout, and English for one it does not know', () => {
    expect(screenLayout('dk').letters[1]).toBe('asdfghjklæø');
    expect(screenLayout('klingon')).toBe(screenLayout('us'));
  });
});

describe('nextShift', () => {
  it('goes from once to locked to off', () => {
    expect(nextShift('off')).toBe('once');
    expect(nextShift('once')).toBe('locked');
    expect(nextShift('locked')).toBe('off');
  });
});

describe('keySize', () => {
  it('fills the width until the keys are wide enough', () => {
    const layout = screenLayout('us');
    expect(keySize(200, layout, 16)).toEqual({ half: 8, height: 18 });
    expect(keySize(2000, layout, 20)).toEqual({ half: 16, height: 20 });
  });
});

describe('drawKey', () => {
  const [key] = keyRows(screenLayout('us'), 'letters', 'off')[0];
  const face = { key, width: 20, height: 18, pressed: false, focusVisible: false };

  it('is filled while it is pressed', () => {
    expect(drawKey(face).get(3, 3)).toBe(0);
    expect(drawKey({ ...face, pressed: true }).get(3, 3)).toBe(1);
  });
});
