import { measureText } from '../core/font';
import { layoutLines, lineOf, verticalTarget } from './functions';

describe('text area layout', () => {
  it('wraps at spaces and keeps every character index', () => {
    const text = 'one two three\nfour';
    const lines = layoutLines(text, measureText('one two') + 10);
    expect(lines.map((l) => l.text)).toEqual(['one two ', 'three', 'four']);
    expect(lines.map((l) => [l.start, l.end])).toEqual([
      [0, 8],
      [8, 13],
      [14, 18],
    ]);
    expect(lineOf(lines, 9)).toBe(1);
  });

  it('moves the caret to the ends past the first and last lines', () => {
    const lines = layoutLines('a\nb', 100);
    expect(verticalTarget(lines, 0, -1, 0, 3)).toBe(0);
    expect(verticalTarget(lines, 2, 1, 0, 3)).toBe(3);
  });
});
