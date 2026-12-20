import { checkPassword, passwordError } from './functions';

describe('lock screen passwords', () => {
  it('accepts the right password, or anything when none is set', () => {
    expect(checkPassword('tiles', 'tiles')).toBe('ok');
    expect(checkPassword('anything', '')).toBe('ok');
    expect(checkPassword('pixels', 'tiles')).toBe('wrong');
    expect(checkPassword('', '')).toBe('empty');
    expect(passwordError('wrong')).toBe('Wrong password.');
  });
});
