import { Bitmap, textBitmap } from '../../lib/relief';
import { largestWord, pitchOnScreen, seededRandom, tilesAlong } from './functions';

describe('play', () => {
  it('gives the same numbers for the same seed', () => {
    const [a, b, other] = [seededRandom(3), seededRandom(3), seededRandom(4)];
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect(other()).not.toBe(first[0]);
    expect(first.every((n) => n >= 0 && n < 1)).toBe(true);
  });

  it('sets a word as large as the box and the tiles allow', () => {
    const letters = textBitmap('Hi');
    expect(largestWord('Hi', letters.width * 3 + 1, 1000).width).toBe(letters.width * 3);
    expect(largestWord('Hi', 1000, letters.height * 2).height).toBe(letters.height * 2);
    expect(largestWord('Hi', 1000, 1000, letters.litCount() * 4).litCount()).toBe(
      letters.litCount() * 4,
    );
    expect(largestWord('', 100, 100).litCount()).toBe(0);
  });

  it('leaves no holes in a quick stroke', () => {
    const drawing = new Bitmap(20, 20);
    const path = tilesAlong({ from: { x: 1.5, y: 2.5 }, to: { x: 15.5, y: 9.5 }, first: false });
    path.forEach(({ x, y }) => drawing.set(x, y));
    for (let x = 1; x <= 15; x++) {
      expect(Array.from({ length: 20 }, (_, y) => drawing.get(x, y)).some(Boolean)).toBe(true);
    }
  });

  it('halves the pitch on a phone', () => {
    expect(pitchOnScreen(4, 390)).toBe(2);
    expect(pitchOnScreen(4, 1280)).toBe(4);
  });
});
