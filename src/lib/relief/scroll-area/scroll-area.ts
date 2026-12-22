import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { ReliefTiles } from '../tiles/tiles';
import {
  BAR_WIDTH_TILES,
  LINE_SCROLL_PX,
  NO_OVERFLOW,
  PAGE_SCROLL_FRACTION,
  STEP_REPEAT_MS,
} from './constants';
import {
  drawScrollBar,
  isLarger,
  sameOverflow,
  scrollBarPartAt,
  scrollPerTile,
  scrollThumb,
} from './functions';
import { ScrollExtent, ScrollOverflow } from './models';

interface ThumbDrag {
  readonly clientY: number;
  readonly scrollTop: number;
}

/**
 * A scrolling region with a one-bit scroll bar: arrow boxes at both ends, a
 * dotted track and a white thumb. When everything fits, the track is
 * empty. Underneath it is ordinary native scrolling, so the wheel, touch and
 * the keyboard all work as usual.
 *
 * With `fit` it is only as tall as its content and stays out of the way:
 * the bar, and the scrolling, come when there is less room than that.
 */
@Component({
  selector: 'rl-scroll-area',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--rl-scroll-bar-width]': '_barWidth',
    '[class.fit]': 'fit()',
    '[class.scrolls]': '_scrolls()',
    '[class.tall]': '_overflow().tall',
    '[class.wide]': '_overflow().wide',
  },
  templateUrl: './scroll-area.html',
  styleUrl: './scroll-area.css',
})
export class ReliefScrollArea {
  readonly label = input('');
  /** Be as tall as the content, and scroll only when there is less room than that. */
  readonly fit = input(false, { transform: booleanAttribute });

  protected readonly _barWidth = String(BAR_WIDTH_TILES);
  protected readonly _viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  protected readonly _content = viewChild.required<ElementRef<HTMLElement>>('content');
  protected readonly _barTiles = viewChild(ReliefTiles);

  protected readonly _overflow = signal<ScrollOverflow>(NO_OVERFLOW, { equal: sameOverflow });
  protected readonly _scrolls = computed(
    () => !this.fit() || this._overflow().tall || this._overflow().wide,
  );

  readonly #injector = inject(Injector);
  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  readonly #extent = signal<ScrollExtent>({ top: 0, total: 1, visible: 1 });
  readonly #thumb = computed(() => scrollThumb(this.#space()[1], this.#extent()));
  #thumbDrag: ThumbDrag | null = null;
  #repeat?: ReturnType<typeof setInterval>;
  #measuring = false;

  protected readonly _bitmap = computed(() =>
    this.fit() && !this._overflow().tall ? null : drawScrollBar(this.#space()[1], this.#thumb()),
  );

  readonly #observing = (() => {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => clearInterval(this.#repeat));
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.#onResize());
      observer.observe(this._viewport().nativeElement);
      observer.observe(this._content().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
      this._sync();
    });
    return true;
  })();

  /** Text wraps to a new width a render later, and only then is it known what does not fit. */
  #onResize(): void {
    if (this.#measuring) return;
    this.#measuring = true;
    afterNextRender(
      {
        mixedReadWrite: () => {
          this.#measuring = false;
          this.#measureOverflow();
        },
      },
      { injector: this.#injector },
    );
  }

  #measureOverflow(): void {
    const viewport = this._viewport().nativeElement;
    const { scrollLeft, scrollTop } = viewport;
    this._overflow.set({ tall: this.fit() && this.#isTall(), wide: this.#isWide() });
    viewport.scrollTo(scrollLeft, scrollTop);
    this._sync();
  }

  /** Measured without the bar, so that making room for one cannot change the answer. */
  #isTall(): boolean {
    const viewport = this._viewport().nativeElement;
    viewport.classList.add('barless');
    const tall = isLarger(this._content().nativeElement.offsetHeight, viewport.clientHeight);
    viewport.classList.remove('barless');
    return tall;
  }

  /** Measured by layout width, because `scrollWidth` counts the shadows round the tiles. */
  #isWide(): boolean {
    const content = this._content().nativeElement;
    const room = content.offsetWidth;
    content.classList.add('narrowest');
    const wide = isLarger(content.offsetWidth, room);
    content.classList.remove('narrowest');
    return wide;
  }

  protected _sync(): void {
    const viewport = this._viewport().nativeElement;
    this.#extent.set({
      top: viewport.scrollTop,
      total: Math.max(1, viewport.scrollHeight),
      visible: Math.max(1, viewport.clientHeight),
    });
  }

  protected _onBarDown(event: PointerEvent): void {
    const tiles = this._barTiles();
    if (event.button !== 0 || !tiles) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    const viewport = this._viewport().nativeElement;
    const page = viewport.clientHeight * PAGE_SCROLL_FRACTION;
    const part = scrollBarPartAt(tiles.pixelAt(event).y, this.#space()[1], this.#thumb());
    switch (part) {
      case 'up':
        return this.#repeatStep(viewport, -LINE_SCROLL_PX);
      case 'down':
        return this.#repeatStep(viewport, LINE_SCROLL_PX);
      case 'track-before':
        return this.#repeatStep(viewport, -page);
      case 'track-after':
        return this.#repeatStep(viewport, page);
      case 'thumb':
        this.#thumbDrag = { clientY: event.clientY, scrollTop: viewport.scrollTop };
    }
  }

  protected _onBarMove(event: PointerEvent): void {
    const thumb = this.#thumb();
    const tileSize = this._barTiles()?.tileSize();
    if (!this.#thumbDrag || !thumb || !tileSize) return;
    const viewport = this._viewport().nativeElement;
    const perTile = scrollPerTile(viewport.scrollHeight - viewport.clientHeight, thumb);
    viewport.scrollTop =
      this.#thumbDrag.scrollTop + ((event.clientY - this.#thumbDrag.clientY) / tileSize) * perTile;
  }

  protected _onBarUp(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
    this.#thumbDrag = null;
    clearInterval(this.#repeat);
  }

  #repeatStep(viewport: HTMLElement, by: number): void {
    viewport.scrollBy({ top: by });
    clearInterval(this.#repeat);
    this.#repeat = setInterval(() => viewport.scrollBy({ top: by }), STEP_REPEAT_MS);
  }
}
