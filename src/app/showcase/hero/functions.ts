import { ReliefCamera } from '../../../lib/relief';
import { SCENES } from './constants';
import { StagePoint } from './models';
import { Scene } from './types';

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function startingSceneIndex(query: string): number {
  return Math.max(0, SCENES.indexOf(new URLSearchParams(query).get('scene') as Scene));
}

export function cameraTurnFor(index: number, sceneCount: number): ReliefCamera {
  const lap = sceneCount % 2 === 0 ? Math.floor(index / sceneCount) : 0;
  return (index + lap) % 2 === 0 ? 'tilt-left' : 'tilt-right';
}

export function offsetWithin(el: HTMLElement, root: HTMLElement): StagePoint {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}
