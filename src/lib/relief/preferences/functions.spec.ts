import { matchesSearch, stepIndex } from './functions';

describe('preferences', () => {
  const sound = { label: 'Sound', keywords: ['volume', 'alert sounds'] };

  it('finds a pane by the start of any word in its label or keywords', () => {
    expect(matchesSearch(sound, '')).toBe(true);
    expect(matchesSearch(sound, 'vol')).toBe(true);
    expect(matchesSearch(sound, 'alert snd')).toBe(false);
    expect(matchesSearch(sound, 'sou ale')).toBe(true);
    expect(matchesSearch(sound, 'network')).toBe(false);
  });

  it('moves through the sidebar with wrapping arrow keys, Home and End', () => {
    expect(stepIndex('ArrowDown', 2, 3)).toBe(0);
    expect(stepIndex('ArrowUp', 0, 3)).toBe(2);
    expect(stepIndex('End', 0, 3)).toBe(2);
    expect(stepIndex('a', 0, 3)).toBe(-1);
  });
});
