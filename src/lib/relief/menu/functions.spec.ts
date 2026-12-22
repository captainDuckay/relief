import { QUIET_INK } from '../core/constants';
import { Bitmap } from '../core/raster';
import {
  choosableIndexes,
  drawMenuPanel,
  drawMenuTrigger,
  menuButtonIndex,
  menuLayout,
  menuMoveFor,
  moveMenuIndex,
} from './functions';
import { MenuItem, MenuTrigger } from './models';

const inkedWith = (bitmap: Bitmap, ink: number): number =>
  bitmap.data.filter((value) => value === ink).length;
const shapes = (bitmap: Bitmap): number[] => Array.from(bitmap.data, (value) => (value ? 1 : 0));

describe('menu navigation', () => {
  const items: MenuItem[] = [
    { value: 'undo', label: 'Undo' },
    { divider: true },
    { value: 'cut', label: 'Cut' },
    { value: 'clear', label: 'Clear', disabled: true },
    { value: 'paste', label: 'Paste' },
  ];

  it('skips dividers and disabled items', () => {
    expect(choosableIndexes(items)).toEqual([0, 2, 4]);
  });

  it('wraps round from either end', () => {
    expect(moveMenuIndex(items, 4, 'next')).toBe(0);
    expect(moveMenuIndex(items, 0, 'previous')).toBe(4);
    expect(moveMenuIndex(items, 2, 'next')).toBe(4);
  });

  it('starts at the first or last item when nothing is active', () => {
    expect(moveMenuIndex(items, -1, 'next')).toBe(0);
    expect(moveMenuIndex(items, -1, 'previous')).toBe(4);
    expect(moveMenuIndex(items, 2, 'first')).toBe(0);
    expect(moveMenuIndex(items, 2, 'last')).toBe(4);
  });

  it('lands nowhere when nothing can be chosen', () => {
    expect(moveMenuIndex([{ divider: true }, { label: 'Off', disabled: true }], -1, 'next')).toBe(
      -1,
    );
  });

  it('maps only the navigation keys', () => {
    expect(menuMoveFor('ArrowDown')).toBe('next');
    expect(menuMoveFor('End')).toBe('last');
    expect(menuMoveFor('constructor')).toBeUndefined();
  });

  it('finds the button for an item past dividers', () => {
    expect(menuButtonIndex(items, 2)).toBe(1);
    expect(menuButtonIndex(items, 4)).toBe(3);
  });
});

describe('disabled menu items', () => {
  const enabled: MenuItem[] = [
    { label: 'Select All', shortcut: '⌘A', icon: 'trash', checked: true },
  ];
  const disabled = enabled.map((item) => ({ ...item, disabled: true }));
  const layout = menuLayout(enabled);

  it('keep every pixel of an enabled item, in quiet ink', () => {
    const panel = drawMenuPanel(disabled, -1, layout);
    const enabledPanel = drawMenuPanel(enabled, -1, layout);
    const emptyPanel = drawMenuPanel([{}], -1, layout);
    expect(shapes(panel)).toEqual(shapes(enabledPanel));
    expect(inkedWith(panel, QUIET_INK)).toBe(enabledPanel.litCount() - emptyPanel.litCount());
  });

  it('do not invert when highlighted', () => {
    expect(drawMenuPanel(disabled, 0, layout).data).toEqual(
      drawMenuPanel(disabled, -1, layout).data,
    );
  });
});

describe('disabled menu trigger', () => {
  const trigger: MenuTrigger = {
    label: 'Edit',
    icon: null,
    variant: 'button',
    open: false,
    pressed: false,
    focusVisible: false,
    disabled: true,
  };

  it.each(['bar', 'button'] as const)('keeps its %s label whole, in quiet ink', (variant) => {
    const labelled = { ...trigger, variant };
    const quiet = drawMenuTrigger(labelled);
    const lit = drawMenuTrigger({ ...labelled, disabled: false });
    const labelRows = (bitmap: Bitmap) =>
      Array.from({ length: 12 }, (_, y) =>
        Array.from({ length: 20 }, (_, x) => (bitmap.get(x + 13, y + 6) ? 1 : 0)),
      );
    expect(labelRows(quiet)).toEqual(labelRows(lit));
    expect(inkedWith(quiet, QUIET_INK)).toBeGreaterThan(0);
  });

  it.each(['bar', 'button'] as const)('does not invert when a %s is pressed', (variant) => {
    const labelled = { ...trigger, variant };
    expect(drawMenuTrigger({ ...labelled, pressed: true }).data).toEqual(
      drawMenuTrigger(labelled).data,
    );
  });
});
