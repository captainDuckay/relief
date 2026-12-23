import { afterKey, besideEachOther, resizedPlaces } from './functions';

const place = (id: string, x: number, width: number, height: number) => ({
  id,
  label: id,
  x,
  y: 0,
  width,
  height,
});

describe('displays on the desk', () => {
  it('gives one of them another size', () => {
    const places = [place('a', 0, 100, 50), place('b', 100, 100, 50)];
    expect(resizedPlaces(places, 'b', { width: 50, height: 100 })).toEqual([
      places[0],
      place('b', 100, 50, 100),
    ]);
  });

  it('puts them side by side on one line, and keeps their order', () => {
    const placed = besideEachOther([place('right', 100, 50, 100), place('left', 0, 80, 40)]);
    expect(placed.map(({ id, x, y }) => ({ id, x, y }))).toEqual([
      { id: 'right', x: 80, y: 0 },
      { id: 'left', x: 0, y: 60 },
    ]);
  });
});

describe('afterKey', () => {
  const text = { value: 'tiles', start: 2, end: 2 };

  it('types at the caret, and over what is selected', () => {
    expect(afterKey(text, 'å')).toEqual({ value: 'tiåles', start: 3, end: 3 });
    expect(afterKey({ ...text, end: 5 }, 'e')).toEqual({ value: 'tie', start: 3, end: 3 });
  });

  it('takes away the character before the caret, or what is selected', () => {
    expect(afterKey(text, 'Backspace')).toEqual({ value: 'tles', start: 1, end: 1 });
    expect(afterKey({ ...text, start: 0 }, 'Backspace')?.value).toBe('les');
    expect(afterKey({ value: '', start: 0, end: 0 }, 'Backspace')?.value).toBe('');
    expect(afterKey({ value: 'a😀', start: 3, end: 3 }, 'Backspace')?.value).toBe('a');
  });

  it('moves the caret, no further than the ends', () => {
    expect(afterKey(text, 'ArrowLeft')?.start).toBe(1);
    expect(afterKey({ value: 'a', start: 1, end: 1 }, 'ArrowRight')?.start).toBe(1);
  });

  it('does nothing for other keys', () => {
    expect(afterKey(text, 'ArrowUp')).toBeNull();
  });
});
