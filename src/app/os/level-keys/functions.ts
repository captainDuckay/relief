import { LevelKind, MediaKey } from './types';

const LEVEL_KEYS: Readonly<Partial<Record<string, readonly [LevelKind, number]>>> = {
  AudioVolumeUp: ['volume', 1],
  AudioVolumeDown: ['volume', -1],
  BrightnessUp: ['brightness', 1],
  BrightnessDown: ['brightness', -1],
};

/** How much one press changes a level. */
const STEP = 5;

/** The level a key changes and by how much, or null for any other key. */
export function levelChange(key: string): { kind: LevelKind; by: number } | null {
  const found = LEVEL_KEYS[key];
  return found ? { kind: found[0], by: found[1] * STEP } : null;
}

export const changedLevel = (value: number, by: number): number =>
  Math.max(0, Math.min(100, value + by));

const MEDIA_KEYS: Readonly<Partial<Record<string, MediaKey>>> = {
  MediaPlayPause: 'toggle',
  MediaTrackNext: 'next',
  MediaTrackPrevious: 'previous',
};

/** What a key does to what is playing, or null for any other key. */
export const mediaKey = (key: string): MediaKey | null => MEDIA_KEYS[key] ?? null;
