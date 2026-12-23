import { isDistinct, pressedKeys } from './functions';

const press = (key: string, held: Partial<KeyboardEvent> = {}, code = '') => ({
  key,
  code,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  metaKey: false,
  ...held,
});

describe('recording keys', () => {
  it('waits while only modifiers are held', () => {
    expect(pressedKeys(press('Control', { ctrlKey: true }), 'other')).toBeNull();
    expect(pressedKeys(press('Shift', { shiftKey: true }), 'mac')).toBeNull();
  });

  it('writes the command key of the platform as mod', () => {
    expect(pressedKeys(press('n', { ctrlKey: true }), 'other')).toBe('mod+n');
    expect(pressedKeys(press('n', { metaKey: true }), 'mac')).toBe('mod+n');
    expect(pressedKeys(press('n', { ctrlKey: true }), 'mac')).toBe('ctrl+n');
  });

  it('puts the modifiers first and names the space bar', () => {
    const held = { ctrlKey: true, altKey: true, shiftKey: true };
    expect(pressedKeys(press('ArrowUp', held), 'other')).toBe('mod+alt+shift+arrowup');
    expect(pressedKeys(press(' ', { ctrlKey: true }), 'other')).toBe('mod+space');
  });

  it('leaves out the Shift that a symbol needs', () => {
    expect(pressedKeys(press('?', { ctrlKey: true, shiftKey: true }), 'other')).toBe('mod+?');
  });

  it('knows what cannot be told from typing', () => {
    expect(['a', 'shift+a', 'arrowup'].some(isDistinct)).toBe(false);
    expect(['mod+a', 'alt+shift+a', 'f5', 'mod+f5'].every(isDistinct)).toBe(true);
  });
});
