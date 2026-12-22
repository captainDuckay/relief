import { CHARACTER_SET } from '../core/font';
import { findShortcut, formatKeys, matchesCombo, parseCombo, spokenCombo } from './functions';
import { Shortcut } from './models';

const press = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);

describe('keyboard shortcuts', () => {
  it('parses combinations, the plus key included', () => {
    expect(parseCombo('mod+shift+z')).toMatchObject({ key: 'z', mod: true, shift: true });
    expect(parseCombo('ctrl++').key).toBe('+');
    expect(parseCombo('Space').key).toBe(' ');
  });

  it('writes combinations the way each platform does', () => {
    expect(formatKeys('mod+shift+z', 'mac')).toBe('⇧⌘Z');
    expect(formatKeys('mod+shift+z', 'other')).toBe('Ctrl+Shift+Z');
    expect(formatKeys('?', 'mac')).toBe('?');
    expect(spokenCombo(parseCombo('mod+n'), 'mac')).toBe('Command N');
  });

  it.each([
    'ctrl+alt+shift+meta+a',
    'enter',
    'escape',
    'backspace',
    'delete',
    'tab',
    'space',
    'arrowleft',
    'arrowright',
    'arrowup',
    'arrowdown',
    '/',
    '?',
    ',',
    '.',
    'mod++',
  ])('writes %s in characters the font has', (keys) => {
    const missing = [...formatKeys(keys, 'mac'), ...formatKeys(keys, 'other')].filter(
      (character) => !CHARACTER_SET.includes(character),
    );
    expect(missing).toEqual([]);
  });

  it('matches mod to Command on a Mac and Control elsewhere', () => {
    const combo = parseCombo('mod+n');
    expect(matchesCombo(combo, press({ key: 'n', metaKey: true }), 'mac')).toBe(true);
    expect(matchesCombo(combo, press({ key: 'n', ctrlKey: true }), 'mac')).toBe(false);
    expect(matchesCombo(combo, press({ key: 'n', ctrlKey: true }), 'other')).toBe(true);
  });

  it('ignores the Shift a symbol needs, and reads the physical key under Option', () => {
    expect(matchesCombo(parseCombo('?'), press({ key: '?', shiftKey: true }), 'mac')).toBe(true);
    const option = press({ key: '˜', code: 'KeyN', altKey: true });
    expect(matchesCombo(parseCombo('alt+n'), option, 'mac')).toBe(true);
  });

  it('prefers scoped shortcuts and leaves text fields alone', () => {
    const run = () => undefined;
    const shortcuts: Shortcut[] = [
      { id: 'global', keys: 'mod+b', label: 'Global', run },
      { id: 'notes', keys: 'mod+b', label: 'Bold', scope: 'notes', run },
    ];
    const event = press({ key: 'b', metaKey: true });
    expect(findShortcut(shortcuts, event, 'notes', 'mac')?.id).toBe('notes');
    expect(findShortcut(shortcuts, event, 'paint', 'mac')?.id).toBe('global');
    const input = document.createElement('input');
    const typed = press({ key: 'b', metaKey: true });
    Object.defineProperty(typed, 'target', { value: input });
    expect(findShortcut(shortcuts, typed, null, 'mac')).toBeNull();
  });
});
