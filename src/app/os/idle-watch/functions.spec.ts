import { awakeLine, timeLeft } from './functions';

describe('idle watch', () => {
  it('counts from when the computer was last used', () => {
    expect(timeLeft(1000, 4000, 1, 10_000)).toBe(7000);
    expect(timeLeft(1000, 90_000, 1, 10_000)).toBe(0);
  });

  it('never goes dark when it is told not to', () => {
    expect(timeLeft(1000, 4000, 0, 10_000)).toBeNull();
  });

  it('says what keeps the screen on', () => {
    expect(awakeLine([])).toBe('');
    expect(awakeLine([{ name: 'Web', reason: 'A film' }, { name: 'Web' }])).toBe(
      'Web keeps the screen on.',
    );
    expect(awakeLine([{ name: 'Web' }, { name: 'Music' }])).toBe(
      'Web and Music keep the screen on.',
    );
  });
});
