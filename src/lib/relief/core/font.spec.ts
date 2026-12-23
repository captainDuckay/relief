import { CHARACTER_SET, glyph, measureText, truncateText } from './font';

const rowsOf = (char: string): string[] => {
  const { bitmap } = glyph(char);
  return Array.from({ length: bitmap.height }, (_, y) =>
    Array.from({ length: bitmap.width }, (_, x) => (bitmap.get(x, y) ? '#' : '.')).join(''),
  );
};

/** Drawn for a character the face does not have. */
const missing = rowsOf('\u{1f408}').join('\n');

describe('letters beyond English', () => {
  it.each([
    ['Danish and Norwegian', 'æøåÆØÅ'],
    ['Swedish and Finnish', 'äöåÄÖÅ'],
    ['Icelandic', 'áðéíóúýþæöÁÐÉÍÓÚÝÞÆÖ'],
    ['German', 'äöüßÄÖÜ„“'],
    ['French', 'àâçéèêëîïôùûüÿœÀÂÇÉÈÊËÎÏÔÙÛÜŸŒ«»'],
    ['Spanish and Portuguese', 'áéíñóúüãõçÁÉÍÑÓÚÜÃÕÇ¿¡'],
    ['Polish', 'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ'],
    ['Czech and Slovak', 'áčďéěíľňóřšťúůýžÁČĎÉĚÍĽŇÓŘŠŤÚŮÝŽ'],
    ['Hungarian', 'áéíóöőúüűÁÉÍÓÖŐÚÜŰ'],
    ['Turkish', 'çğıöşüÇĞİÖŞÜ'],
    ['Romanian', 'ăâîșțĂÂÎȘȚ'],
    ['a keyboard', '~^`{}|\\$€£§'],
  ])('has every letter for %s', (_, letters) => {
    const absent = [...letters].filter((letter) => rowsOf(letter).join('\n') === missing);
    expect(absent).toEqual([]);
  });

  it('draws every accented letter differently from its letter', () => {
    for (const letter of 'éèêëãåäăąçñőÉÅÄÖŻŠ') {
      expect(rowsOf(letter)).not.toEqual(rowsOf(letter.normalize('NFD')[0]));
    }
  });

  it('takes the dot off an i with an accent', () => {
    expect(rowsOf('í').slice(2, 8)).toEqual(Array(6).fill('.##.'));
  });

  it('keeps capitals with an accent on the baseline', () => {
    expect(rowsOf('É')[7]).toBe(rowsOf('E')[7]);
    expect(rowsOf('É')[8]).toBe('.....');
  });
});

describe('truncateText', () => {
  const name = 'Applications 2026';

  it('has an ellipsis to draw', () => {
    expect(CHARACTER_SET).toContain('…');
  });

  it('leaves text that fits as it is', () => {
    expect(truncateText('Budget', 200)).toBe('Budget');
    expect(truncateText('', 0)).toBe('');
  });

  it('leaves text that fits exactly as it is, and cuts it one pixel short of that', () => {
    expect(truncateText(name, measureText(name))).toBe(name);
    expect(truncateText(name, measureText(name) - 1)).toBe('Applications 20…');
  });

  it('cuts after the last whole letter that leaves room for the ellipsis', () => {
    const width = measureText('Applic…');
    expect(truncateText(name, width)).toBe('Applic…');
    expect(truncateText(name, width - 1)).toBe('Appli…');
  });

  it('leaves no space before the ellipsis', () => {
    expect(truncateText('Minutes of the meeting', measureText('Minutes of …'))).toBe('Minutes of…');
  });

  it('keeps to a very narrow width', () => {
    const ellipsis = measureText('…');
    expect(truncateText(name, ellipsis)).toBe('…');
    expect(truncateText(name, ellipsis - 1)).toBe('');
    expect(truncateText(name, -5)).toBe('');
  });
});
