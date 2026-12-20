import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { drawnTileSize, pointerToPixel, tileGeometry } from '../core/functions';
import { ClientPoint, PixelPoint, PixelSize, TileGeometry } from '../core/models';
import {
  paintTiles,
  paintTilesDirty,
  readPitch,
  readSupersample,
  readTileColors,
} from '../core/painter';
import { Bitmap } from '../core/raster';
import { RevealDirection } from '../core/types';
import { DEFAULT_REVEAL_DURATION_MS, PAINT_LOG_KEY } from './constants';
import { canvasScale, paintKey, paintOwner, revealProgress } from './functions';
import { PaintRecord } from './models';
import { PaintKind } from './types';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function paintLog(): PaintRecord[] | undefined {
  return (globalThis as { [PAINT_LOG_KEY]?: PaintRecord[] })[PAINT_LOG_KEY];
}

interface SettledPaint {
  readonly bitmap: Bitmap;
  readonly key: string;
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

  #progress = 1;
  #revealStarted = false;
  #frame = 0;
  #observer?: IntersectionObserver;
  #geometry?: TileGeometry;
  /** The size the host was last laid out at, which can trail a bitmap that has just changed. */
  #laidOut?: PixelSize;
  /** The last bitmap painted in full, with its shadow, and what it was painted with. */
  #settled?: SettledPaint;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      cancelAnimationFrame(this.#frame);
      this.#observer?.disconnect();
    });

    afterRenderEffect({
      write: () => {
        const bitmap = this.bitmap();
        const elevation = this.elevation();
        this.#env.version();
        const devicePixelRatio = this.#env.devicePixelRatio();
        untracked(() => {
          this.#startRevealOnce();
          this.#paint(bitmap, elevation, devicePixelRatio);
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
    this.#paint(this.bitmap(), this.elevation(), this.#env.devicePixelRatio());
  }

  #paint(bitmap: Bitmap, elevation: number, devicePixelRatio: number): void {
    const host = this.#host;
    if (typeof HTMLCanvasElement === 'undefined') return;
    if (!host.isConnected) {
      // Projected content can be created before it is attached: try again
      // once it is in the document.
      cancelAnimationFrame(this.#frame);
      this.#frame = requestAnimationFrame(() => this.#repaint());
      return;
    }
    const log = paintLog();
    const started = log ? performance.now() : 0;
    const pitch = readPitch(host);
    const scale = canvasScale(devicePixelRatio, readSupersample(host), pitch, bitmap);
    const geo = tileGeometry(pitch, scale, elevation);
    this.#geometry = geo;
    host.style.width = `${bitmap.width * geo.cssTile}px`;
    host.style.height = `${bitmap.height * geo.cssTile}px`;
    this.#laidOut = { width: bitmap.width, height: bitmap.height };
    host.dataset['tier'] = geo.tier;
    const kind = this.#paintCanvases(bitmap, geo);
    if (!log) return;
    const ink = this._inkCanvas().nativeElement;
    log.push({
      element: host,
      owner: paintOwner(host),
      kind,
      durationMs: performance.now() - started,
      litTiles: bitmap.litCount(),
      canvasPixels: 2 * ink.width * ink.height,
    });
  }

  #paintCanvases(bitmap: Bitmap, geo: TileGeometry): PaintKind {
    const arriving = this.#progress < 1 && this.reveal() !== 'none';
    const ink = this._inkCanvas().nativeElement;
    const shadow = this._shadowCanvas().nativeElement;
    const colors = readTileColors(this.#host);
    const key = paintKey(geo, colors);
    if (
      !arriving &&
      this.#settled?.key === key &&
      paintTilesDirty(ink, shadow, this.#settled.bitmap, bitmap, geo, colors)
    ) {
      this.#settled = { bitmap, key };
      return 'partial';
    }
    this.#settled = arriving ? undefined : { bitmap, key };
    paintTiles(
      ink,
      shadow,
      bitmap,
      geo,
      colors,
      { progress: this.#progress, direction: this.reveal() },
      !arriving,
    );
    this.#showShadowOnceLanded(shadow, arriving);
    return arriving ? 'arriving' : 'full';
  }

  #showShadowOnceLanded(shadow: HTMLCanvasElement, arriving: boolean): void {
    if (arriving) shadow.style.opacity = '0';
    else if (shadow.style.opacity === '0') requestAnimationFrame(() => (shadow.style.opacity = ''));
  }
}
