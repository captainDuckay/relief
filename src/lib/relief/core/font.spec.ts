import { CHARACTER_SET, measureText, truncateText } from './font';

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
