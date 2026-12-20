import { badgeText, drawBadge } from './functions';

describe('badge', () => {
  it('caps the count at max with a plus, and shows nothing for a plain dot', () => {
    expect(badgeText(7, 99)).toBe('7');
    expect(badgeText(120, 99)).toBe('99+');
    expect(badgeText(null, 99)).toBe('');
  });

  it('draws a small dot without text and a pill at least as wide as it is tall with it', () => {
    expect(drawBadge('').width).toBe(6);
    const pill = drawBadge('1');
    expect(pill.width).toBeGreaterThanOrEqual(pill.height);
  });
});
