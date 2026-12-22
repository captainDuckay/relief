import { DestroyRef, afterRenderEffect, inject, signal, untracked } from '@angular/core';
import { ReliefEnvironment } from './environment';
import { tileGeometry, tilesThatFit } from './functions';
import { readPitch, readSupersample } from './painter';

/**
 * Measures its host and reports its size in whole tiles. Components that fill
 * the space they are given (dividers, cards) build their bitmap from this.
 */
export function measureInTiles(host: HTMLElement, env: ReliefEnvironment) {
  const size = signal<[number, number]>([0, 0]);
  const destroyRef = inject(DestroyRef);
  if (typeof ResizeObserver === 'undefined') return size.asReadonly();
  const update = (width: number, height: number) => {
    const geo = tileGeometry(readPitch(host), env.devicePixelRatio(), 1, readSupersample(host));
    const next = tilesThatFit(width, height, geo.cssTile);
    const [w, h] = size();
    if (next[0] !== w || next[1] !== h) size.set(next);
  };
  const observer = new ResizeObserver(([entry]) => {
    const box = entry.contentBoxSize?.[0];
    update(
      box ? box.inlineSize : entry.contentRect.width,
      box ? box.blockSize : entry.contentRect.height,
    );
  });
  observer.observe(host);
  // A new pitch changes how many tiles fit even when the box keeps its size.
  // Read after render: a plane announces its pitch before the DOM has it.
  const pitchWatcher = afterRenderEffect({
    read: () => {
      env.version();
      untracked(() => update(host.clientWidth, host.clientHeight));
    },
  });
  destroyRef.onDestroy(() => {
    observer.disconnect();
    pitchWatcher.destroy();
  });
  return size.asReadonly();
}
