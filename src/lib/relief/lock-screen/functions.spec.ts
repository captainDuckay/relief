import { checkPassword, lockScreenLayout, passwordError } from './functions';

describe('lock screen passwords', () => {
  it('accepts the right password, or anything when none is set', () => {
    expect(checkPassword('tiles', 'tiles')).toBe('ok');
    expect(checkPassword('anything', '')).toBe('ok');
    expect(checkPassword('pixels', 'tiles')).toBe('wrong');
    expect(checkPassword('', '')).toBe('empty');
    expect(passwordError('wrong')).toBe('Wrong password.');
  });
});

describe('lock screen layout', () => {
  const layout = (width: number, height: number) =>
    lockScreenLayout('09:22 AM', 4, 600, { width, height });

  it('keeps the clock four times closer while there is room', () => {
    expect(layout(1440, 900)).toEqual({ clock: 4, compact: false });
  });

  it('brings the clock less close on a short or narrow screen', () => {
    expect(layout(1440, 720).clock).toBeLessThan(4);
    expect(layout(1440, 720).compact).toBe(false);
    expect(layout(390, 900).clock).toBeLessThan(4);
    expect(layout(390, 900).compact).toBe(false);
  });

  it('closes up when even the smallest clock leaves too little height', () => {
    expect(layout(1440, 630)).toEqual({ clock: 1, compact: true });
  });
});
