import { changedCopies, drawPrintPreview, parsePages, sheetCount, sheetLabel } from './functions';

describe('printing', () => {
  it.each([
    ['3', [3]],
    ['1-3, 5', [1, 2, 3, 5]],
    ['5,1 – 2,2', [1, 2, 5]],
  ])('reads the range %s', (range, pages) => {
    expect(parsePages(range, 6)).toEqual(pages);
  });

  it.each(['', '0', '7', '4-2', '1-', 'two', '1,,2'])('does not take %j for a range', (range) => {
    expect(parsePages(range, 6)).toBeNull();
  });

  it('counts paper, with every copy on sheets of its own', () => {
    expect(sheetCount(3, 1, false)).toBe(3);
    expect(sheetCount(3, 2, true)).toBe(4);
    expect(sheetLabel(1)).toBe('1 sheet');
    expect(sheetLabel(4)).toBe('4 sheets');
  });

  it('keeps between one copy and the most there can be', () => {
    expect(changedCopies(1, -1)).toBe(1);
    expect(changedCopies(98, 5)).toBe(99);
  });

  it('draws the same size however the paper lies and however much there is', () => {
    const sizes = [true, false].flatMap((landscape) =>
      [0, 1, 40].map((sheets) => {
        const { width, height } = drawPrintPreview({ landscape, sheets, twoSided: true });
        return `${width} ${height}`;
      }),
    );
    expect(new Set(sizes).size).toBe(1);
  });
});
