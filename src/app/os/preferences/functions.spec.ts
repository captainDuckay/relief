import { COMMANDS } from '../commands/constants';
import { commandKeys, contrastFor, defaultDensity, sharedKeys, wallpaperBitmap } from './functions';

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

describe('chosen keys', () => {
  const same = (keys: string) => keys;

  it('uses the chosen keys in place of the ones a command came with', () => {
    const keys = commandKeys(COMMANDS, { copy: 'alt+c', save: '' });
    expect(keys.get('copy')).toBe('alt+c');
    expect(keys.get('save')).toBe('');
    expect(keys.get('paste')).toBe('mod+v');
  });

  it('leaves alone what belongs to something else', () => {
    expect(commandKeys(COMMANDS, {}).has('undo')).toBe(false);
  });

  it('starts with no two commands on the same keys', () => {
    expect(sharedKeys(COMMANDS, commandKeys(COMMANDS, {}), same).size).toBe(0);
  });

  it('names what else the keys do', () => {
    const shared = sharedKeys(COMMANDS, commandKeys(COMMANDS, { open: 'mod+z' }), same);
    expect(shared.get('open')).toBe('Undo');
    expect(shared.get('undo')).toBe('Open');
  });
});
