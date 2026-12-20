import { contrastFor, defaultDensity, wallpaperBitmap } from './functions';

describe('desktop preferences', () => {
  it('steps the contrast up as the screen gets brighter', () => {
    expect(contrastFor(50)).toBe('ambient');
    expect(contrastFor(80)).toBe('standard');
    expect(contrastFor(95)).toBe('high');
  });

  it('starts dense on narrow screens', () => {
    expect(defaultDensity(390)).toBe('dense');
    expect(defaultDensity(1440)).toBe('standard');
  });

  it('tiles the pattern across the whole desktop, and nothing when plain', () => {
    expect(wallpaperBitmap([16, 8], 'plain')).toBeNull();
    expect(wallpaperBitmap([0, 0], 'gray')).toBeNull();
    const gray = wallpaperBitmap([16, 8], 'gray')!;
    expect(gray.litCount()).toBe(64);
  });
});
