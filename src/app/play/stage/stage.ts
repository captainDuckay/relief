import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import {
  PixelPoint,
  PixelSize,
  ReliefEnvironment,
  ReliefTiles,
  measureInTiles,
} from '../../../lib/relief';
import { StageLayer, StageStroke } from '../models';

const MS_PER_SECOND = 1000;

/** Tiles that fill a plane, with a clock that only runs while they are on the screen. */
@Component({
  selector: 'app-stage',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stage.html',
  styleUrl: './stage.css',
  host: {
    role: 'img',
    '[attr.aria-label]': 'label()',
    '(pointerdown)': '_press($event)',
    '(pointermove)': '_move($event)',
    '(pointerup)': '_release()',
    '(pointercancel)': '_release()',
    '(pointerleave)': 'hovered.emit(null)',
  },
})
export class Stage {
  readonly layers = input.required<readonly StageLayer[]>();
  readonly label = input.required<string>();
  readonly framesPerSecond = input.required<number>();
  readonly playing = input.required<boolean>();

  readonly resized = output<PixelSize>();
  readonly ticked = output<void>();
  readonly stroked = output<StageStroke>();
  readonly hovered = output<PixelPoint | null>();

  protected readonly _tiles = viewChildren(ReliefTiles);

  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #size = measureInTiles(this.#host, inject(ReliefEnvironment));
  readonly #onScreen = signal(false);
  #last: PixelPoint | null = null;

  constructor() {
    effect(() => {
      const [width, height] = this.#size();
      if (width && height) this.resized.emit({ width, height });
    });
    this.#watchScreen();
    effect((onCleanup) => {
      if (!this.playing() || !this.#onScreen()) return;
      const interval = MS_PER_SECOND / this.framesPerSecond();
      let due = performance.now() + interval;
      let frame = 0;
      const step = (now: number) => {
        frame = requestAnimationFrame(step);
        if (now < due) return;
        due = Math.max(due + interval, now);
        this.ticked.emit();
      };
      frame = requestAnimationFrame(step);
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  #watchScreen(): void {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      this.#onScreen.set(entries[entries.length - 1].isIntersecting);
    });
    observer.observe(this.#host);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  protected _press(event: PointerEvent): void {
    if (event.button !== 0) return;
    const point = this.#pointAt(event);
    if (!point) return;
    if (event.isTrusted) this.#host.setPointerCapture(event.pointerId);
    this.#last = point;
    this.stroked.emit({ from: point, to: point, first: true });
  }

  protected _move(event: PointerEvent): void {
    const point = this.#pointAt(event);
    if (!point) return;
    this.hovered.emit(point);
    if (!this.#last) return;
    this.stroked.emit({ from: this.#last, to: point, first: false });
    this.#last = point;
  }

  protected _release(): void {
    this.#last = null;
  }

  #pointAt(event: PointerEvent): PixelPoint | null {
    return this._tiles()[0]?.pixelAt(event) ?? null;
  }
}
