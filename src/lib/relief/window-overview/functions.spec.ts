import { CARD_HEIGHT_TILES, CARD_WIDTH_TILES, NAME_TOP_TILES } from './constants';
import { afterClosing, cardPicture, drawWindowCard, foundWindows } from './functions';
import { OverviewWindow } from './models';

const windows: OverviewWindow[] = [
  { id: 'web', label: 'Tiles - Web', icon: 'app', keywords: ['internet'] },
  { id: 'notes', label: 'Note Pad', icon: 'document' },
];

describe('foundWindows', () => {
  it('keeps the order they were used in', () => {
    expect(foundWindows(windows, '')).toEqual(windows);
  });

  it('finds a window by its title or a keyword', () => {
    expect(foundWindows(windows, 'note').map(({ id }) => id)).toEqual(['notes']);
    expect(foundWindows(windows, 'inter').map(({ id }) => id)).toEqual(['web']);
  });
});

describe('afterClosing', () => {
  it('goes to the card that took the place, or the last one', () => {
    expect(afterClosing(0, 2)).toBe(0);
    expect(afterClosing(2, 2)).toBe(1);
    expect(afterClosing(0, 0)).toBe(-1);
  });
});

describe('drawWindowCard', () => {
  it('stripes the title bar only of the chosen one', () => {
    const face = { icon: null, label: 'Note Pad', chosen: false };
    expect(drawWindowCard(face).get(40, 5)).toBe(0);
    expect(drawWindowCard({ ...face, chosen: true }).get(40, 5)).toBe(1);
  });

  it('keeps a long title within the card', () => {
    const bitmap = drawWindowCard({
      icon: null,
      label: 'A title that never ends at all',
      chosen: true,
    });
    expect(bitmap.width).toBe(CARD_WIDTH_TILES);
    expect(bitmap.get(0, NAME_TOP_TILES + 1)).toBe(0);
  });

  it('leaves the picture room in the window', () => {
    const { x, y } = cardPicture();
    expect(x).toBeGreaterThan(0);
    expect(y + 32).toBeLessThan(CARD_HEIGHT_TILES - 2);
  });
});
