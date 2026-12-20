import { signal } from '@angular/core';
import { CURSOR_HOTSPOTS, CursorName } from '../../../../lib/relief';
import { CLICK_HOLD_MS, FRAME_MS, POINTER_START, PRESS_MS } from '../constants';
import { easeInOut, offsetWithin, wait } from '../functions';
import { StagePoint } from '../models';

export class ScriptedPointer {
  readonly shape = signal<CursorName>('arrow');

  readonly #stage: () => HTMLElement | undefined;
  readonly #element: () => HTMLElement | undefined;
  readonly #pitch: () => number;
  #at: StagePoint = POINTER_START;
  #alive = true;

  constructor(
    stage: () => HTMLElement | undefined,
    element: () => HTMLElement | undefined,
    pitch: () => number,
  ) {
    this.#stage = stage;
    this.#element = element;
    this.#pitch = pitch;
  }

  get alive(): boolean {
    return this.#alive;
  }

  get pitch(): number {
    return this.#pitch();
  }

  stop(): void {
    this.#alive = false;
  }

  find(selector: string): HTMLElement {
    const el = this.#stage()?.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Scene element ${selector} is missing`);
    return el;
  }

  findAll(selector: string): HTMLElement[] {
    return Array.from(this.#stage()?.querySelectorAll<HTMLElement>(selector) ?? []);
  }

  target(el: HTMLElement, fx: number, fy: number): StagePoint {
    const stage = this.#stage();
    const { x, y } = stage ? offsetWithin(el, stage) : { x: 0, y: 0 };
    return { x: x + el.offsetWidth * fx, y: y + el.offsetHeight * fy };
  }

  setShape(shape: CursorName): void {
    this.shape.set(shape);
    this.#draw();
  }

  place(el: HTMLElement, fx: number, fy: number): void {
    this.placeAt(this.target(el, fx, fy));
  }

  placeAt(point: StagePoint): void {
    this.#at = point;
    this.#draw();
  }

  async animate(duration: number, step: (t: number) => void): Promise<void> {
    const start = performance.now();
    while (this.#alive) {
      const t = Math.min(1, (performance.now() - start) / duration);
      step(t);
      if (t >= 1) break;
      await wait(FRAME_MS);
    }
  }

  async moveTo(el: HTMLElement, fx: number, fy: number, duration: number): Promise<void> {
    await this.moveToPoint(this.target(el, fx, fy), duration);
    el.dispatchEvent(new PointerEvent('pointerenter'));
  }

  async moveToPoint(to: StagePoint, duration: number): Promise<void> {
    const from = this.#at;
    await this.animate(duration, (t) => {
      const e = easeInOut(t);
      this.placeAt({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e });
    });
  }

  async press(el: HTMLElement): Promise<void> {
    el.dispatchEvent(new PointerEvent('pointerdown', { button: 0 }));
    await wait(PRESS_MS);
  }

  release(el: HTMLElement): void {
    el.dispatchEvent(new PointerEvent('pointerup', { button: 0 }));
  }

  async click(el: HTMLElement): Promise<void> {
    await this.press(el);
    await wait(CLICK_HOLD_MS);
    this.release(el);
    el.dispatchEvent(new PointerEvent('pointerleave'));
  }

  #draw(): void {
    const el = this.#element();
    if (!el) return;
    const tile = this.#pitch();
    const [hx, hy] = CURSOR_HOTSPOTS[this.shape()];
    el.style.left = `${(Math.round(this.#at.x / tile) - hx) * tile}px`;
    el.style.top = `${(Math.round(this.#at.y / tile) - hy) * tile}px`;
  }
}
