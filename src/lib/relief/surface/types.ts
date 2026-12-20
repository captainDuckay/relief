import type { RELIEF_HUES } from './constants';

export type ReliefTone = 'deep' | 'pale' | 'night';
export type ReliefContrast = 'ambient' | 'standard' | 'high';
export type ReliefCamera = 'flat' | 'tilt-left' | 'tilt-right';
export type ReliefHueName = keyof typeof RELIEF_HUES | 'graphite';
