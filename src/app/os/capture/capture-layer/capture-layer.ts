import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  CaptureOptions,
  ReliefAreaFrame,
  ReliefAreaPicker,
  ReliefCaptureBar,
  ReliefEnvironment,
  ScreenArea,
  readPitch,
  tileGeometry,
} from '../../../../lib/relief';
import { WindowId } from '../../apps/types';
import { PixelArea } from '../../machine/models';
import { DesktopSession } from '../../session/desktop-session';
import { inPixels, inTiles, windowSelector } from '../functions';
import { ScreenCapture } from '../screen-capture';

/**
 * Over the whole screen while a picture is prepared: the bar, the area being
 * picked, or a frame around the window that is pointed at.
 */
@Component({
  selector: 'app-capture-layer',
  imports: [ReliefCaptureBar, ReliefAreaPicker, ReliefAreaFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './capture-layer.html',
  styleUrl: './capture-layer.css',
})
export class CaptureLayer {
  protected readonly _capture = inject(ScreenCapture);
  readonly #session = inject(DesktopSession);
  readonly #env = inject(ReliefEnvironment);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly bar = viewChild.required(ReliefCaptureBar);
  private readonly picker = viewChild(ReliefAreaPicker);

  protected readonly _windows = computed(() => {
    const { minimized } = this.#session.windows();
    return this.#session
      .switcherApps()
      .filter(({ id }) => !minimized.includes(id as WindowId))
      .map(({ id, label }) => ({ id, label }));
  });

  protected readonly _dragging = signal(false);
  protected readonly _pointed = signal('');
  readonly #framed = computed(() => this._pointed() || this._capture.options().window);
  protected readonly _frame = computed<ScreenArea | null>(() => {
    this.#session.windows();
    const box = this.#boxOf(this.#framed());
    return box && inTiles(box, this.#tileSize());
  });

  readonly #focusBefore = document.activeElement as HTMLElement | null;
  readonly #startsInTheBar = afterNextRender(() => this.bar().focus());

  protected _point(event: PointerEvent): void {
    this._pointed.set(this.#windowAt(event));
  }

  protected _choose(event: MouseEvent): void {
    const window = this.#windowAt(event);
    if (window) this._change({ ...this._capture.options(), window });
  }

  /** A window that is chosen goes in front, so that nothing covers it. */
  protected _change(options: CaptureOptions): void {
    if (options.window !== this._capture.options().window) {
      this.#session.raise(options.window as WindowId);
    }
    this._capture.options.set(options);
  }

  protected _take(): void {
    const { window } = this._capture.options();
    const area = this.picker()?.picked();
    const picked = area ? inPixels(area, this.#tileSize()) : null;
    this._capture.take(() => picked ?? this.#boxOf(window));
    this.#giveFocusBack();
  }

  protected _close(): void {
    this._capture.open.set(false);
    this.#giveFocusBack();
  }

  #giveFocusBack(): void {
    this.#focusBefore?.focus({ preventScroll: true });
  }

  #windowAt({ clientX, clientY }: MouseEvent): string {
    const under = document
      .elementsFromPoint(clientX, clientY)
      .find((element) => !this.#host.contains(element));
    return under?.closest<HTMLElement>('[data-window]')?.dataset['window'] ?? '';
  }

  #boxOf(window: string): PixelArea | null {
    if (!window) return null;
    const box = document.querySelector(windowSelector(window as WindowId))?.getBoundingClientRect();
    return box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null;
  }

  #tileSize(): number {
    this.#env.version();
    return tileGeometry(readPitch(this.#host), this.#env.devicePixelRatio()).cssTile;
  }
}
