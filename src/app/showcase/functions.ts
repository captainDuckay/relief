import { ReliefTone } from '../../lib/relief';
import {
  HERO_MIN_PITCH,
  HERO_PITCH_SCALE,
  NARROW_MAX_PITCH,
  NARROW_VIEWPORT_PX,
} from './constants';

export function startingPitch(requested: number, viewportWidth: number): number {
  return viewportWidth < NARROW_VIEWPORT_PX ? Math.min(NARROW_MAX_PITCH, requested) : requested;
}

export function heroPitchFor(pitch: number): number {
  return Math.max(HERO_MIN_PITCH, Math.round(pitch * HERO_PITCH_SCALE));
}

export function windowToneFor(tone: ReliefTone): ReliefTone {
  return tone === 'deep' ? 'pale' : tone;
}
