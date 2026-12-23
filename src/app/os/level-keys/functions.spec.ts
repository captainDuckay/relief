import { changedLevel, levelChange, mediaKey } from './functions';

describe('level keys', () => {
  it('knows the keys for volume and brightness only', () => {
    expect(levelChange('AudioVolumeDown')).toEqual({ kind: 'volume', by: -5 });
    expect(levelChange('BrightnessUp')).toEqual({ kind: 'brightness', by: 5 });
    expect(levelChange('ArrowUp')).toBeNull();
  });

  it('stays between nothing and everything', () => {
    expect(changedLevel(98, 5)).toBe(100);
    expect(changedLevel(2, -5)).toBe(0);
  });

  it('knows the keys for music', () => {
    expect(mediaKey('MediaPlayPause')).toBe('toggle');
    expect(mediaKey('a')).toBeNull();
  });
});
