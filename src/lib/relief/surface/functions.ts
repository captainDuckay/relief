import { GRAPHITE_CHROMA, RELIEF_HUES, SPECTRUM_PERIOD_S } from './constants';
import { ReliefContrast, ReliefHueName, ReliefTone } from './types';

/** Someone who asks the system for more contrast gets Pale planes, unless a plane is Night. */
export function resolveTone(
  tone: ReliefTone | undefined,
  parentTone: ReliefTone | undefined,
  moreContrast: boolean,
): ReliefTone {
  if (moreContrast && tone !== 'night' && parentTone !== 'night') return 'pale';
  return tone ?? parentTone ?? 'deep';
}

/** Someone who asks the system for more contrast gets High ink everywhere. */
export function resolveContrast(
  contrast: ReliefContrast | undefined,
  parentContrast: ReliefContrast | undefined,
  moreContrast: boolean,
): ReliefContrast {
  if (moreContrast) return 'high';
  return contrast ?? parentContrast ?? 'standard';
}

/** The OKLCH hue angle of a plane, or null to inherit its parent's. */
export function hueAngle(hue: ReliefHueName | number | undefined): number | null {
  if (hue === undefined) return null;
  if (hue === 'graphite') return RELIEF_HUES.violet;
  return typeof hue === 'number' ? hue : RELIEF_HUES[hue];
}

/** The OKLCH chroma override of a plane, or null to keep the palette's. */
export function chromaFor(hue: ReliefHueName | number | undefined): number | null {
  return hue === 'graphite' ? GRAPHITE_CHROMA : null;
}

/** A negative animation delay that starts the spectrum walk at a plane's own hue instead of at red. */
export function spectrumDelay(hueAngle: number | null): string {
  return `${-((hueAngle ?? RELIEF_HUES.violet) / 360) * SPECTRUM_PERIOD_S}s`;
}
