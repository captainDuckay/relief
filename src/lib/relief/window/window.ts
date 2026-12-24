import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { paperClip } from '../core/paper';
import { DesktopSize } from '../desktop/types';
import { ReliefWindowManager } from '../desktop/window-manager';
import { ReliefSurface } from '../surface/surface';
import { ReliefTone } from '../surface/types';
import { ReliefTiles } from '../tiles/tiles';
import { GRIP_AREA_TILES, MIN_WIDTH_TILES, TITLE_BAR_HEIGHT_TILES } from './constants';
import {
  clampToDesktop,
  drawWindowChrome,
  nudgeOffset,
  resizedFrame,
  tileLength,
  withinReach,
  zoomedFrame,
} from './functions';
import { TilePoint, WindowFrame } from './models';
import { ReliefTileDrag } from './tile-drag';

const NO_DESKTOP: DesktopSize = [0, 0];
let nextWindowId = 0;

/**
 * A window on a desktop: a plane of its own with a title bar. The active
 * window has a striped title bar with a close box and a zoom box; the
 * others keep only their title. Drag it by the title bar, a whole tile at a
 * time; resize it from the grip; double-click the title to roll it up.
 * With the title bar focused, the arrow keys move it. When the desktop changes
 * size, a zoomed window keeps filling it and any other stays within reach.
 */
@Component({
  selector: 'rl-window',
  imports: [ReliefSurface, ReliefTiles, ReliefTileDrag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'dialog',
    '[attr.aria-label]': 'title()',
    '[class.active]': '_active()',
    '[class.collapsed]': 'collapsed()',
    '[style.left]': '_left()',
    '[style.top]': '_top()',
    '[style.width]': '_width()',
    '[style.height]': '_height()',
    '[style.z-index]': '_z()',
    '[style.--rl-window-title-height]': '_titleBarHeight',
    '[style.--rl-window-grip-area]': '_gripArea',
    '[style.--rl-window-min-width]': '_minWidth',
    '(pointerdown)': '_focus()',
    '(focusin)': '_focus()',
  },
  templateUrl: './window.html',
  styleUrl: './window.css',
})
export class ReliefWindow {
  readonly title = input('');
  /** Position and size, in tiles of the desktop. A height of 0 fits the content. */
  readonly x = model(8);
  readonly y = model(8);
  readonly width = model(160);
  readonly height = model(0);
  readonly tone = input<ReliefTone>('pale');
  readonly closable = input(true, { transform: booleanAttribute });
  readonly zoomable = input(true, { transform: booleanAttribute });
  readonly resizable = input(true, { transform: booleanAttribute });
  /** Shows a minimize box beside the zoom box; pressing it emits `minimized`. */
  readonly minimizable = input(false, { transform: booleanAttribute });
  readonly collapsed = model(false);
  readonly closed = output<void>();
  readonly minimized = output<void>();

  protected readonly _titleBarHeight = String(TITLE_BAR_HEIGHT_TILES);
  protected readonly _gripArea = String(GRIP_AREA_TILES);
  protected readonly _minWidth = String(MIN_WIDTH_TILES);

  readonly #id = `rl-window-${nextWindowId++}`;
  readonly #manager = inject(ReliefWindowManager, { optional: true });
  private readonly titleBar = viewChild.required<ElementRef<HTMLElement>>('titleBar');
  readonly #size = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  #dragStart: WindowFrame | null = null;

  protected readonly _active = computed(
    () => !this.#manager || this.#manager.active() === this.#id,
  );
  protected readonly _z = computed(() => this.#manager?.z(this.#id) ?? null);
  protected readonly _left = computed(() => tileLength(this.x()));
  protected readonly _top = computed(() => tileLength(this.y()));
  protected readonly _width = computed(() => tileLength(this.width()));
  protected readonly _height = computed(() => {
    if (this.collapsed()) return tileLength(TITLE_BAR_HEIGHT_TILES);
    return this.height() ? tileLength(this.height()) : null;
  });

  /** Where a zoomed window goes back to; null when it is not zoomed. */
  protected readonly _restoreFrame = signal<WindowFrame | null>(null);
  protected readonly _zoomLabel = computed(
    () => `${this._restoreFrame() ? 'Restore' : 'Zoom'} ${this.title()}`,
  );

  protected readonly _chrome = computed(() => {
    const [width, height] = this.#size();
    return drawWindowChrome({
      width,
      height,
      title: this.title(),
      active: this._active(),
      collapsed: this.collapsed(),
      closable: this.closable(),
      zoomable: this.zoomable(),
      minimizable: this.minimizable(),
      resizable: this.resizable(),
    });
  });
  protected readonly _paperClip = computed(() => paperClip(this._chrome()));

  readonly #registration = (() => {
    this.#manager?.register(this.#id);
    inject(DestroyRef).onDestroy(() => this.#manager?.unregister(this.#id));
    return true;
  })();

  readonly #followDesktop = effect(() => {
    const desktop = this.#desktopSize();
    untracked(() => this.#fitTo(desktop));
  });

  /** Brings the window to the front and moves focus to its title bar. */
  focus(): void {
    this.titleBar().nativeElement.focus();
  }

  protected _focus(): void {
    this.#manager?.focus(this.#id);
  }

  protected _onMoveStart(): void {
    this.#dragStart = this.#frame();
  }

  protected _onMove(offset: TilePoint): void {
    if (this.#dragStart) this.#moveTo(this.#dragStart.x + offset.x, this.#dragStart.y + offset.y);
  }

  protected _onResizeStart(): void {
    this.#dragStart = { ...this.#frame(), height: this.height() || this.#size()[1] };
  }

  protected _onResize(offset: TilePoint): void {
    if (!this.#dragStart) return;
    const { width, height } = resizedFrame(this.#dragStart, offset);
    this.width.set(width);
    this.height.set(height);
  }

  protected _onTitleKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const offset = nudgeOffset(event.key, event.shiftKey);
    if (!offset) return;
    event.preventDefault();
    this.#moveTo(this.x() + offset.x, this.y() + offset.y);
  }

  protected _toggleZoom(): void {
    const restore = this._restoreFrame();
    if (restore) {
      this._restoreFrame.set(null);
      this.#setFrame(withinReach(restore, this.#desktopSize()));
      return;
    }
    const zoomed = zoomedFrame(this.#desktopSize());
    if (!zoomed) return;
    this._restoreFrame.set(this.#frame());
    this.#setFrame(zoomed);
  }

  #desktopSize(): DesktopSize {
    return this.#manager?.size() ?? NO_DESKTOP;
  }

  #fitTo(desktop: DesktopSize): void {
    const zoomed = zoomedFrame(desktop);
    if (!zoomed) return;
    this.#setFrame(this._restoreFrame() ? zoomed : withinReach(this.#frame(), desktop));
  }

  #moveTo(x: number, y: number): void {
    const position = clampToDesktop(x, y, this.width(), this.#desktopSize());
    this.x.set(position.x);
    this.y.set(position.y);
  }

  #frame(): WindowFrame {
    return { x: this.x(), y: this.y(), width: this.width(), height: this.height() };
  }

  #setFrame(frame: WindowFrame): void {
    this.x.set(frame.x);
    this.y.set(frame.y);
    this.width.set(frame.width);
    this.height.set(frame.height);
  }
}
