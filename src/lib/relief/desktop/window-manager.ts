import { Injectable, computed, signal } from '@angular/core';
import { raised, without } from './functions';
import { WindowFrame } from '../window/models';
import { DesktopSize } from './types';

/**
 * Keeps the windows of one desktop in order: the last one focused is on top
 * and is the active window. Provided by `rl-desktop`.
 */
@Injectable()
export class ReliefWindowManager {
  readonly #order = signal<readonly string[]>([]);
  /** The desktop's size in tiles, for zooming a window to fill it. */
  readonly size = signal<DesktopSize>([0, 0]);
  /** Where the window being dragged would land, in tiles; null when it would stay where it is. */
  readonly landing = signal<WindowFrame | null>(null);
  readonly active = computed(() => this.#order().at(-1) ?? null);

  register(id: string): void {
    this.#order.update((order) => raised(order, id));
  }

  unregister(id: string): void {
    this.#order.update((order) => without(order, id));
  }

  focus(id: string): void {
    if (this.active() !== id) this.register(id);
  }

  /** Stacking order: 1 at the back. */
  z(id: string): number {
    return this.#order().indexOf(id) + 1;
  }
}
