import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterEveryRender,
  afterRenderEffect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { canvasStrips, drawnTileSize, pointerToPixel, tileGeometry } from '../core/functions';
import {
  CanvasLayout,
  ClientPoint,
  PaintStyle,
  PixelPoint,
  PixelSize,
  TileGeometry,
} from '../core/models';
import { paintStripLayout, paintStripLayoutDirty, readPaintStyle } from '../core/painter';
import { Bitmap } from '../core/raster';
import { RevealDirection } from '../core/types';
import { DEFAULT_REVEAL_DURATION_MS, PAINT_LOG_KEY } from './constants';
import { canvasSupersample, paintKey, paintOwner, revealProgress } from './functions';
import { PaintRecord } from './models';
import { PaintKind } from './types';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function paintLog(): PaintRecord[] | undefined {
  return (globalThis as { [PAINT_LOG_KEY]?: PaintRecord[] })[PAINT_LOG_KEY];
}

interface SettledPaint {
  readonly bitmap: Bitmap;
  readonly key: string;
  readonly layout: CanvasLayout;
}

/**
 * Paints a Bitmap as tiles. Every visible Relief component is built on this.
 *
 * Its size is always a whole number of tiles, and it reads its pitch from the
 * `--rl-pitch` custom property, so the same component can be dense in a
 * toolbar and monumental in a hero without any change to its code.
 */
@Component({
  selector: 'rl-tiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tiles.html',
  styleUrl: './tiles.css',
})
export class ReliefTiles {
  /** The 1-bit image to paint. */
  readonly bitmap = input.required<Bitmap>();
  /** How high the tiles float above their plane: scales the shadow. */
  readonly elevation = input(1);
  /** Direction tiles arrive from the first time they appear on screen. */
  readonly reveal = input<RevealDirection>('none');
  /** How long the arrival takes, in milliseconds. */
  readonly revealDuration = input(DEFAULT_REVEAL_DURATION_MS);
  /** How long the arrival waits before it starts, in milliseconds. */
  readonly revealDelay = input(0);

  protected readonly _inkCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('ink');
  protected readonly _shadowCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('shadow');

  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #env = inject(ReliefEnvironment);
  readonly #injector = inject(Injector);

  #progress = 1;
  #revealStarted = false;
  #frame = 0;
  #observer?: IntersectionObserver;
  #stopWaitingForPage?: () => void;
  #geometry?: TileGeometry;
  /** The size the host was last laid out at, which can trail a bitmap that has just changed. */
  #laidOut?: PixelSize;
  /** The last bitmap painted in full, with its shadow, and what it was painted with. */
  #settled?: SettledPaint;
  #arriving?: SettledPaint;
  #style?: PaintStyle;
  #styleEnvVersion = -1;
  #hostWidth = '';
  #hostHeight = '';
  #hostTier = '';
  #inkCanvases: HTMLCanvasElement[] = [];
  #shadowCanvases: HTMLCanvasElement[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      cancelAnimationFrame(this.#frame);
      this.#observer?.disconnect();
      this.#stopWaitingForPage?.();
    });

    afterRenderEffect({
      write: () => {
        const bitmap = this.bitmap();
        const elevation = this.elevation();
        const envVersion = this.#env.version();
        const devicePixelRatio = this.#env.devicePixelRatio();
        untracked(() => {
          this.#startRevealOnce();
          this.#paint(bitmap, elevation, devicePixelRatio, envVersion);
        });
      },
    });
  }

  /** The geometry used for the last paint, for components that lay out DOM over tiles. */
  get lastGeometry(): TileGeometry | undefined {
    return this.#geometry;
  }

  /** Plays the arrival animation again. */
  replay(): void {
    if (this.reveal() === 'none') return;
    this.#revealStarted = true;
    this.#animate();
  }

  /** Where a pointer falls on the bitmap, in bitmap pixels, measured from the tiles as drawn. */
  pixelAt(point: ClientPoint): PixelPoint {
    return pointerToPixel(
      point,
      this.#host.getBoundingClientRect(),
      this.#laidOut ?? this.bitmap(),
    );
  }

  /** One tile in viewport CSS pixels, as drawn: for turning a drag into whole tiles. */
  tileSize(): number {
    return drawnTileSize(this.#host.getBoundingClientRect(), this.#laidOut ?? this.bitmap());
  }

  #startRevealOnce(): void {
    if (this.#revealStarted || this.reveal() === 'none') return;
    this.#revealStarted = true;
    this.#progress = 0;
    if (typeof IntersectionObserver === 'undefined') {
      this.#animate();
      return;
    }
    this.#observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        this.#observer?.disconnect();
        this.#animate();
      }
    });
    this.#observer.observe(this.#host);
  }

  #animate(): void {
    cancelAnimationFrame(this.#frame);
    if (matchMedia(REDUCED_MOTION_QUERY).matches) {
      this.#progress = 1;
      this.#repaint();
      return;
    }
    const start = performance.now() + this.revealDelay();
    const duration = this.revealDuration();
    this.#progress = 0;
    const step = (now: number) => {
      this.#progress = revealProgress(now, start, duration);
      this.#repaint();
      if (this.#progress < 1) this.#frame = requestAnimationFrame(step);
    };
    this.#frame = requestAnimationFrame(step);
  }

  #repaint(): void {
    this.#paint(this.bitmap(), this.elevation(), this.#env.devicePixelRatio(), this.#env.version());
  }

  #paintOnceOnPage(): void {
    if (this.#stopWaitingForPage) return;
    const paintIfOnPage = () => {
      if (this.#host.isConnected) this.#repaint();
    };
    const everyRender = afterEveryRender({ write: paintIfOnPage }, { injector: this.#injector });
    // Angular does not render when other code moves the tiles. The host has no
    // size before its first paint, and the canvas none after a blank one.
    const resize =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(paintIfOnPage);
    resize?.observe(this.#host);
    resize?.observe(this._inkCanvas().nativeElement);
    this.#stopWaitingForPage = () => {
      this.#stopWaitingForPage = undefined;
      everyRender.destroy();
      resize?.disconnect();
    };
  }

  #ensureCanvasPool(stripCount: number): void {
    const baseInk = this._inkCanvas().nativeElement;
    const baseShadow = this._shadowCanvas().nativeElement;
    if (!this.#inkCanvases.length) {
      this.#inkCanvases = [baseInk];
      this.#shadowCanvases = [baseShadow];
    }
    const needed = Math.max(1, stripCount);
    while (this.#inkCanvases.length < needed) {
      const shadowClone = baseShadow.cloneNode(false) as HTMLCanvasElement;
      shadowClone.style.opacity = baseShadow.style.opacity;
      this.#shadowCanvases[this.#shadowCanvases.length - 1].after(shadowClone);
      this.#shadowCanvases.push(shadowClone);

      const inkClone = baseInk.cloneNode(false) as HTMLCanvasElement;
      this.#inkCanvases[this.#inkCanvases.length - 1].after(inkClone);
      this.#inkCanvases.push(inkClone);
    }
    while (this.#inkCanvases.length > needed) {
      const extraInk = this.#inkCanvases.pop()!;
      const extraShadow = this.#shadowCanvases.pop()!;
      extraInk.width = extraInk.height = 0;
      extraShadow.width = extraShadow.height = 0;
      extraInk.remove();
      extraShadow.remove();
    }
  }

  #paint(bitmap: Bitmap, elevation: number, devicePixelRatio: number, envVersion: number): void {
    const host = this.#host;
    if (typeof HTMLCanvasElement === 'undefined') return;
    if (!host.isConnected) {
      this.#paintOnceOnPage();
      return;
    }
    this.#stopWaitingForPage?.();
    const log = paintLog();
    const started = log ? performance.now() : 0;
    if (!this.#style || this.#styleEnvVersion !== envVersion) {
      this.#style = readPaintStyle(host);
      this.#styleEnvVersion = envVersion;
    }
    const style = this.#style;
    const supersample = canvasSupersample(devicePixelRatio, style.supersample, style.pitch, bitmap);
    const geo = tileGeometry(style.pitch, devicePixelRatio, elevation, supersample);
    const key = paintKey(geo, style.colors);
    const arriving = this.#progress < 1 && this.reveal() !== 'none';

    if (!arriving && this.#settled?.bitmap === bitmap && this.#settled.key === key) {
      return;
    }

    this.#geometry = geo;
    const widthPx = `${bitmap.width * geo.cssTile}px`;
    const heightPx = `${bitmap.height * geo.cssTile}px`;
    if (this.#hostWidth !== widthPx) {
      host.style.width = widthPx;
      this.#hostWidth = widthPx;
    }
    if (this.#hostHeight !== heightPx) {
      host.style.height = heightPx;
      this.#hostHeight = heightPx;
    }
    this.#laidOut = { width: bitmap.width, height: bitmap.height };
    if (this.#hostTier !== geo.tier) {
      host.dataset['tier'] = geo.tier;
      this.#hostTier = geo.tier;
    }

    const painted = this.#paintCanvases(bitmap, geo, style, key, arriving);
    if (!painted || !log) return;
    let canvasPixels = 0;
    for (let i = 0; i < this.#inkCanvases.length; i++) {
      canvasPixels +=
        this.#inkCanvases[i].width * this.#inkCanvases[i].height +
        this.#shadowCanvases[i].width * this.#shadowCanvases[i].height;
    }
    log.push({
      element: host,
      owner: paintOwner(host),
      kind: painted.kind,
      durationMs: performance.now() - started,
      litTiles: painted.litTiles ?? bitmap.litCount(),
      canvasPixels,
    });
  }

  #paintCanvases(
    bitmap: Bitmap,
    geo: TileGeometry,
    style: PaintStyle,
    key: string,
    arriving: boolean,
  ): { readonly kind: PaintKind; readonly litTiles?: number } | null {
    if (!arriving && this.#settled?.key === key) {
      const outcome = paintStripLayoutDirty(
        this.#inkCanvases,
        this.#shadowCanvases,
        this.#settled.layout,
        this.#settled.bitmap,
        bitmap,
        geo,
        style.colors,
      );
      if (outcome === 'noop') {
        this.#settled = { bitmap, key, layout: this.#settled.layout };
        return null;
      }
      if (outcome === 'painted') {
        this.#settled = { bitmap, key, layout: this.#settled.layout };
        return { kind: 'partial' };
      }
    }

    let layout: CanvasLayout;
    if (arriving && this.#arriving?.bitmap === bitmap && this.#arriving.key === key) {
      layout = this.#arriving.layout;
    } else {
      const sameSizeUpdate =
        !arriving &&
        this.#settled?.key === key &&
        this.#settled.bitmap.width === bitmap.width &&
        this.#settled.bitmap.height === bitmap.height;
      layout = canvasStrips(bitmap, geo, !sameSizeUpdate);
    }

    this.#ensureCanvasPool(layout.strips.length);
    if (arriving) {
      this.#arriving = { bitmap, key, layout };
      this.#settled = undefined;
    } else {
      this.#arriving = undefined;
      this.#settled = { bitmap, key, layout };
    }
    paintStripLayout(
      this.#inkCanvases,
      this.#shadowCanvases,
      layout,
      bitmap,
      geo,
      style.colors,
      { progress: this.#progress, direction: this.reveal() },
      !arriving,
    );
    this.#showShadowOnceLanded(arriving);
    return { kind: arriving ? 'arriving' : 'full', litTiles: layout.bounds?.litCount ?? 0 };
  }

  #showShadowOnceLanded(arriving: boolean): void {
    const shadows = this.#shadowCanvases;
    if (arriving) {
      for (let i = 0; i < shadows.length; i++) shadows[i].style.opacity = '0';
      return;
    }
    if (shadows[0]?.style.opacity === '0') {
      requestAnimationFrame(() => {
        for (let i = 0; i < this.#shadowCanvases.length; i++) {
          this.#shadowCanvases[i].style.opacity = '';
        }
      });
    }
  }
}
