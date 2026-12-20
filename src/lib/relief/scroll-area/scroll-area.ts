import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { ReliefTiles } from '../tiles/tiles';
import { BAR_WIDTH_TILES, LINE_SCROLL_PX, PAGE_SCROLL_FRACTION, STEP_REPEAT_MS } from './constants';
import { drawScrollBar, scrollBarPartAt, scrollPerTile, scrollThumb } from './functions';
import { ScrollExtent } from './models';

interface ThumbDrag {
  readonly clientY: number;
  readonly scrollTop: number;
}

/**
 * A scrolling region with a one-bit scroll bar: arrow boxes at both ends, a
 * dotted track and a white thumb. When everything fits, the track is
 * empty. Underneath it is ordinary native scrolling, so the wheel, touch and
 * the keyboard all work as usual.
 */
@Component({
  selector: 'rl-scroll-area',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--rl-scroll-bar-width]': '_barWidth' },
  templateUrl: './scroll-area.html',
  styleUrl: './scroll-area.css',
})
export class ReliefScrollArea {
  readonly label = input('');

  protected readonly _barWidth = String(BAR_WIDTH_TILES);
  protected readonly _viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  protected readonly _content = viewChild.required<ElementRef<HTMLElement>>('content');
  protected readonly _barTiles = viewChild(ReliefTiles);

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  readonly #extent = signal<ScrollExtent>({ top: 0, total: 1, visible: 1 });
  readonly #thumb = computed(() => scrollThumb(this.#space()[1], this.#extent()));
  #thumbDrag: ThumbDrag | null = null;
  #repeat?: ReturnType<typeof setInterval>;

  protected readonly _bitmap = computed(() => drawScrollBar(this.#space()[1], this.#thumb()));

  readonly #observing = (() => {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => clearInterval(this.#repeat));
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this._sync());
      observer.observe(this._viewport().nativeElement);
      observer.observe(this._content().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
      this._sync();
    });
    return true;
  })();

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
