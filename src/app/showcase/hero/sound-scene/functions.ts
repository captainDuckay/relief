import { StagePoint } from '../models';

export function volumeHandle(volume: number): StagePoint {
  return { x: 0.02 + (volume / 100) * 0.94, y: 0.78 };
}
