import { DIAL } from './constants';
import { DialFraction } from './models';

const TAU = Math.PI * 2;

export function dialPoint(value: number, steps: number): DialFraction {
  const angle = (value / steps) * TAU;
  return {
    fx: 0.5 + (Math.sin(angle) * DIAL.outer) / DIAL.width,
    fy: 0.5 - (Math.cos(angle) * DIAL.outer) / DIAL.height,
  };
}

export function wrapStep(value: number, steps: number): number {
  return ((value % steps) + steps) % steps;
}

export function clockText(hour: number, minute: number): string {
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${pad(hour)}:${pad(minute)}`;
}
