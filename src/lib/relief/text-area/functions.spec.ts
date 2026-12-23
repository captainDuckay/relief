import { measureText } from '../core/font';
import { layoutLines, lineBoxOf, lineOf, verticalTarget } from './functions';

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

  it('wraps between characters in a script without spaces', () => {
    const lines = layoutLines('文字文字文字', measureText('文字文字') + 10);
    expect(lines.map((l) => l.text)).toEqual(['文字文字', '文字']);
  });

  it('moves the caret to the ends past the first and last lines', () => {
    const lines = layoutLines('a\nb', 100);
    expect(verticalTarget(lines, 0, -1, 0, 3)).toBe(0);
    expect(verticalTarget(lines, 2, 1, 0, 3)).toBe(3);
  });

  it('places a line by its share of the area, which is never shorter than its rows', () => {
    const lines = layoutLines('a\nb', 100);
    const first = lineBoxOf(lines, 0, 2);
    const second = lineBoxOf(lines, 2, 2);
    expect(second.top - first.top).toBeCloseTo(first.height);
    expect(first.top + second.top + second.height).toBeCloseTo(100);
    expect(lineBoxOf(lines, 0, 4).height).toBeLessThan(first.height);
  });
});
