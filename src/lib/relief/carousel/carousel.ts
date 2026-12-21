import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefText } from '../text/text';
import { ReliefTiles } from '../tiles/tiles';
import {
  carouselBitmap,
  clampIndex,
  dragOffset,
  easeInOutCubic,
  flingTarget,
  itemWindows,
  itemsPerPixel,
  picture,
  restingSlots,
  wheelOffset,
} from './functions';
import { CarouselItem, DragSample, StageWindow } from './models';

const MIN_FILL_WIDTH = 120;
const PAN_MS = 520;
const AUTOPLAY_PAN_MS = 1400;
const WHEEL_SETTLE_MS = 140;
/** Tiles a press must travel before it becomes a drag rather than a click. */
const DRAG_THRESHOLD_TILES = 3;
const VELOCITY_SAMPLES = 5;
const KEY_TARGETS: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index) => index + 1,
  ArrowLeft: (index) => index - 1,
  Home: () => 0,
  End: (_, count) => count - 1,
};

function sameWindows(
  a: readonly (StageWindow | null)[],
  b: readonly (StageWindow | null)[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const wa = a[i];
    const wb = b[i];
    if (wa === wb) continue;
    if (!wa || !wb || wa.x !== wb.x || wa.width !== wb.width) return false;
  }
  return true;
}

interface Drag {
  readonly startX: number;
  readonly from: number;
  moved: boolean;
}

/**
 * A multi-browse carousel: one large item, a medium one and a sliver of the
 * next. As it moves, each item's window narrows while its picture stays put,
 * so pictures slide under their frames the way the wallpaper's camera slides
 * over the desk. Drag it, scroll it sideways, or use the arrows; it settles
 * on an item with a slow, eased pan.
 */
@Component({
  selector: 'rl-carousel',
  imports: [ReliefTiles, ReliefIconButton, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    'aria-roledescription': 'carousel',
    '[attr.aria-label]': 'label()',
    '[class.fill]': 'width() === 0',
  },
  templateUrl: './carousel.html',
  styleUrl: './carousel.css',
})
export class ReliefCarousel {
  readonly items = input<readonly CarouselItem[]>([]);
  readonly label = input('Gallery');
  /** Width in tiles, or 0 to fill the space it is given. */
  readonly width = input(240, { transform: numberAttribute });
  readonly height = input(110, { transform: numberAttribute });
  /** Seconds between automatic moves, or 0 to stay put. Pauses under the pointer or focus. */
  readonly autoplay = input(0, { transform: numberAttribute });
  /** Fires when the large item is clicked. */
  readonly opened = output<CarouselItem>();

  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('itemButton');
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly tiles = viewChild.required(ReliefTiles);

  protected readonly _focusRing = signal(-1);
  protected readonly _paused = signal(false);

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  /** Where the carousel is, in items; fractional while it moves. */
  readonly #offset = signal(0);
  #panFrame = 0;
  #wheelTimer: ReturnType<typeof setTimeout> | undefined;
  #drag: Drag | null = null;
  /** Whether the last press became a drag, so its click does not open an item. */
  #dragged = false;
  #samples: DragSample[] = [];

  readonly #cleanup = inject(DestroyRef).onDestroy(() => {
    cancelAnimationFrame(this.#panFrame);
    clearTimeout(this.#wheelTimer);
  });

  readonly #autoplaying = effect((onCleanup) => {
    const seconds = this.autoplay();
    if (!seconds || this._paused() || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    const timer = setInterval(() => untracked(() => this.#advance()), seconds * 1000);
    onCleanup(() => clearInterval(timer));
  });

  readonly #stageWidth = computed(() =>
    this.width() > 0 ? this.width() : Math.max(MIN_FILL_WIDTH, this.#space()[0]),
  );
  readonly #slots = computed(() => restingSlots(this.#stageWidth()));
  readonly #largeWidth = computed(() => this.#slots()[1].width);
  readonly #windows = computed(
    () => itemWindows(this.items().length, this.#slots(), this.#offset()),
    { equal: sameWindows },
  );
  readonly #pictures = computed(() =>
    this.items().map((item) => picture(item.picture, this.#largeWidth(), this.height())),
  );

  protected readonly _index = computed(() =>
    clampIndex(Math.round(this.#offset()), this.items().length),
  );
  protected readonly _hitAreas = computed(() => {
    const width = this.#stageWidth();
    return this.#windows().map(
      (slot) => slot && { left: (slot.x / width) * 100, width: (slot.width / width) * 100 },
    );
  });

  protected readonly _bitmap = computed(() =>
    carouselBitmap({
      width: this.#stageWidth(),
      height: this.height(),
      largeWidth: this.#largeWidth(),
      items: this.items(),
      pictures: this.#pictures(),
      windows: this.#windows(),
      focusRing: this._focusRing(),
    }),
  );

  /** Moves to an item with an eased pan. */
  go(index: number, duration = PAN_MS): void {
    const target = clampIndex(index, this.items().length);
    cancelAnimationFrame(this.#panFrame);
    const from = this.#offset();
    if (from === target) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.#offset.set(target);
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      this.#offset.set(from + (target - from) * easeInOutCubic(t));
      if (t < 1) this.#panFrame = requestAnimationFrame(step);
    };
    this.#panFrame = requestAnimationFrame(step);
  }

  protected _onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    cancelAnimationFrame(this.#panFrame);
    this.#drag = { startX: event.clientX, from: this.#offset(), moved: false };
    this.#dragged = false;
    this.#samples = [{ time: event.timeStamp, offset: this.#offset() }];
  }

  protected _onPointerMove(event: PointerEvent): void {
    const drag = this.#drag;
    if (!drag) return;
    const tiles = (event.clientX - drag.startX) / this.tiles().tileSize();
    if (!drag.moved && Math.abs(tiles) > DRAG_THRESHOLD_TILES) {
      drag.moved = this.#dragged = true;
      this.stage().nativeElement.setPointerCapture?.(event.pointerId);
    }
    if (!drag.moved) return;
    const offset = dragOffset(
      drag.from - tiles * itemsPerPixel(this.#largeWidth()),
      this.items().length,
    );
    this.#offset.set(offset);
    this.#samples.push({ time: event.timeStamp, offset });
    if (this.#samples.length > VELOCITY_SAMPLES) this.#samples.shift();
  }

  protected _onPointerUp(): void {
    const drag = this.#drag;
    this.#drag = null;
    if (drag?.moved) this.go(flingTarget(this.#samples, this.#offset()));
  }

  protected _onWheel(event: WheelEvent): void {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    cancelAnimationFrame(this.#panFrame);
    const moved = (event.deltaX / this.tiles().tileSize()) * itemsPerPixel(this.#largeWidth());
    this.#offset.set(wheelOffset(this.#offset() + moved, this.items().length));
    clearTimeout(this.#wheelTimer);
    this.#wheelTimer = setTimeout(() => this.go(Math.round(this.#offset())), WHEEL_SETTLE_MS);
  }

  protected _onKey(event: KeyboardEvent): void {
    const target = KEY_TARGETS[event.key];
    if (!target) return;
    event.preventDefault();
    const count = this.items().length;
    const to = target(this._index(), count);
    this.go(to);
    requestAnimationFrame(() =>
      this.buttons()[clampIndex(to, count)]?.nativeElement.focus({ preventScroll: true }),
    );
  }

  protected _onFocus(event: FocusEvent, i: number): void {
    this._focusRing.set((event.target as HTMLElement).matches(':focus-visible') ? i : -1);
  }

  protected _onItemClick(i: number): void {
    if (this.#dragged) return;
    if (i === this._index()) this.opened.emit(this.items()[i]);
    else this.go(i);
  }

  #advance(): void {
    const next = this._index() + 1;
    this.go(next >= this.items().length ? 0 : next, AUTOPLAY_PAN_MS);
  }
}
