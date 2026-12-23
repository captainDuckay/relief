import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { tileGeometry } from '../core/functions';
import { measureInTiles } from '../core/measure';
import { ClientPoint } from '../core/models';
import { readPitch } from '../core/painter';
import { paperClip } from '../core/paper';
import { ReliefContextMenu } from '../context-menu/context-menu';
import { DesktopSize } from '../desktop/types';
import { ReliefWindowManager } from '../desktop/window-manager';
import { MenuItem } from '../menu/models';
import { ReliefSurface } from '../surface/surface';
import { ReliefTone } from '../surface/types';
import { ReliefTiles } from '../tiles/tiles';
import {
  FULLSCREEN_LAYER,
  GRIP_AREA_TILES,
  MIN_HEIGHT_TILES,
  MIN_WIDTH_TILES,
  PULL_TILES,
  TITLE_BAR_HEIGHT_TILES,
} from './constants';
import {
  clampToDesktop,
  drawWindowChrome,
  landingAt,
  nudgeOffset,
  placedFrame,
  pulledFrame,
  resizedFrame,
  tileLength,
  tileOffset,
  windowMenu,
  withinReach,
} from './functions';
import { TilePoint, WindowFrame } from './models';
import { ReliefTileDrag } from './tile-drag';
import { WindowCommand, WindowPlacement } from './types';

const NO_DESKTOP: DesktopSize = [0, 0];
let nextWindowId = 0;

/**
 * A window on a desktop: a plane of its own with a title bar. The active
 * window has a striped title bar with a close box and a zoom box; the
 * others keep only their title. Drag it by the title bar, a whole tile at a
 * time; resize it from the grip; double-click the title to roll it up.
 * With the title bar focused, the arrow keys move it. Right-click the title
 * bar, or press Shift+F10 on it, for a menu of all that can be done with the
 * window. When the desktop changes size, a window that fills it or half of it
 * keeps doing so and any other stays within reach.
 *
 * For a program that draws its own content, `flush` lets that content reach
 * the frame and `fullscreen` gives it the whole screen. One that insists on
 * its own title bar is `bare`: it gets the frame alone, and `follow` lets it
 * move the window from the bar it draws.
 *
 * Dropped with the pointer at the side of the desktop, a window fills that
 * half, in a corner that quarter, and at the top all of it. Pulled away
 * again it has the size it had before.
 */
@Component({
  selector: 'rl-window',
  imports: [ReliefSurface, ReliefTiles, ReliefTileDrag, ReliefContextMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'dialog',
    '[attr.aria-label]': 'title()',
    '[class.active]': '_active()',
    '[class.collapsed]': 'collapsed()',
    '[class.flush]': 'flush()',
    '[class.fullscreen]': 'fullscreen()',
    '[class.bare]': 'bare()',
    '[style.left]': '_left()',
    '[style.top]': '_top()',
    '[style.width]': '_width()',
    '[style.height]': '_height()',
    '[style.z-index]': '_z()',
    '[style.--rl-window-title-height]': '_titleBarHeight',
    '[style.--rl-window-grip-area]': '_gripArea',
    '[style.--rl-window-min-width]': 'minWidth()',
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
  /** Lets the content reach the frame, without the room a window's own content gets. */
  readonly flush = input(false, { transform: booleanAttribute });
  /** Only a frame, for content that draws its own title bar. */
  readonly bare = input(false, { transform: booleanAttribute });
  /** Covers the whole screen, menu bar and dock included, with nothing but the content. */
  readonly fullscreen = input(false, { transform: booleanAttribute });
  /** The smallest the window can be made, in tiles. */
  readonly minWidth = input(MIN_WIDTH_TILES, { transform: numberAttribute });
  readonly minHeight = input(MIN_HEIGHT_TILES, { transform: numberAttribute });
  readonly collapsed = model(false);
  readonly closed = output<void>();
  readonly minimized = output<void>();

  protected readonly _titleBarHeight = String(TITLE_BAR_HEIGHT_TILES);
  protected readonly _gripArea = String(GRIP_AREA_TILES);

  readonly #id = `rl-window-${nextWindowId++}`;
  readonly #manager = inject(ReliefWindowManager, { optional: true });
  private readonly titleBar = viewChild.required<ElementRef<HTMLElement>>('titleBar');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #document = inject(DOCUMENT);
  readonly #env = inject(ReliefEnvironment);
  readonly #size = measureInTiles(this.#host, this.#env);
  #dragStart: WindowFrame | null = null;
  /** Where on the desktop the title bar was taken hold of. */
  #grabbed: TilePoint | null = null;
  #stopFollowing: (() => void) | null = null;

  protected readonly _active = computed(
    () => !this.#manager || this.#manager.active() === this.#id,
  );
  protected readonly _z = computed(() =>
    this.fullscreen() ? FULLSCREEN_LAYER : (this.#manager?.z(this.#id) ?? null),
  );
  protected readonly _left = computed(() => this.#unlessFullscreen(this.x()));
  protected readonly _top = computed(() => this.#unlessFullscreen(this.y()));
  protected readonly _width = computed(() => this.#unlessFullscreen(this.width()));
  protected readonly _height = computed(() => {
    if (this.fullscreen()) return null;
    if (this.collapsed()) return tileLength(TITLE_BAR_HEIGHT_TILES);
    return this.height() ? tileLength(this.height()) : null;
  });

  protected readonly _placement = signal<WindowPlacement | null>(null);
  /** Where the window goes when it is dropped now. */
  #landing: WindowPlacement | null = null;
  /** Where a placed window goes back to. */
  #restoreFrame: WindowFrame | null = null;
  protected readonly _zoomLabel = computed(
    () => `${this._placement() ? 'Restore' : 'Zoom'} ${this.title()}`,
  );
  protected readonly _menu = computed(() =>
    windowMenu({
      placement: this._placement(),
      collapsed: this.collapsed(),
      closable: this.closable(),
      zoomable: this.zoomable(),
      minimizable: this.minimizable(),
      resizable: this.resizable(),
    }),
  );

  protected readonly _chrome = computed(() => {
    const [width, height] = this.#size();
    return drawWindowChrome({
      width,
      height,
      bare: this.bare(),
      title: this.title(),
      active: this._active(),
      collapsed: this.collapsed(),
      closable: this.closable(),
      zoomable: this.zoomable(),
      minimizable: this.minimizable(),
      resizable: this.resizable() && !this.flush(),
    });
  });
  protected readonly _paperClip = computed(() => paperClip(this._chrome()));

  readonly #registration = (() => {
    this.#manager?.register(this.#id);
    inject(DestroyRef).onDestroy(() => {
      this.#stopFollowing?.();
      this.#manager?.landing.set(null);
      this.#manager?.unregister(this.#id);
    });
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

  /** Fills the desktop or one half of it; `'back'` returns the window to where it was. */
  place(placement: WindowPlacement | 'back'): void {
    if (placement === 'back') return this.#putBack();
    const placed = placedFrame(placement, this.#desktopSize());
    if (!placed) return;
    this.#restoreFrame ??= this.#frame();
    this._placement.set(placement);
    this.#setFrame(placed);
  }

  /**
   * Moves the window with the pointer until its button comes up, for content
   * that draws its own bar. A button that is up already moves nothing.
   */
  follow(): void {
    this.#stopFollowing?.();
    let from: ClientPoint | null = null;
    const onMove = (event: PointerEvent) => {
      if (!event.buttons) return onEnd();
      if (!from) {
        from = { clientX: event.clientX, clientY: event.clientY };
        this._onMoveStart(from);
      } else this._onMove(tileOffset(from, event, this.#tileSize()));
    };
    const onEnd = () => {
      this.#stopFollowing?.();
      this._onMoveEnd();
    };
    this.#document.addEventListener('pointermove', onMove);
    this.#document.addEventListener('pointerup', onEnd);
    this.#document.addEventListener('pointercancel', onEnd);
    this.#stopFollowing = () => {
      this.#document.removeEventListener('pointermove', onMove);
      this.#document.removeEventListener('pointerup', onEnd);
      this.#document.removeEventListener('pointercancel', onEnd);
      this.#stopFollowing = null;
    };
  }

  protected _focus(): void {
    this.#manager?.focus(this.#id);
  }

  protected _onMoveStart(press: ClientPoint): void {
    this.#dragStart = this.#frame();
    const desktop = (this.#host.offsetParent ?? this.#host).getBoundingClientRect();
    const corner = { clientX: desktop.left, clientY: desktop.top };
    this.#grabbed = tileOffset(corner, press, this.#tileSize());
  }

  protected _onMove(offset: TilePoint): void {
    if (!this.#dragStart || !this.#grabbed) return;
    const pointer = { x: this.#grabbed.x + offset.x, y: this.#grabbed.y + offset.y };
    if (this._placement()) {
      if (Math.max(Math.abs(offset.x), Math.abs(offset.y)) < PULL_TILES) return;
      this.#dragStart = pulledFrame(this.#dragStart, this.#restoreFrame!, this.#grabbed);
      this.#setFrame(this.#dragStart);
      this.#restoreFrame = null;
      this._placement.set(null);
    }
    this.#moveTo(this.#dragStart.x + offset.x, this.#dragStart.y + offset.y);
    const canLand = this.zoomable() && this.resizable();
    this.#landing = canLand ? landingAt(pointer, this.#desktopSize()) : null;
    this.#manager?.landing.set(
      this.#landing ? placedFrame(this.#landing, this.#desktopSize()) : null,
    );
  }

  protected _onMoveEnd(): void {
    const landing = this.#landing;
    const before = this.#dragStart;
    this.#landing = null;
    this.#dragStart = null;
    this.#manager?.landing.set(null);
    if (!landing) return;
    this.place(landing);
    this.#restoreFrame = before;
  }

  protected _onResizeStart(): void {
    this.#dragStart = { ...this.#frame(), height: this.height() || this.#size()[1] };
  }

  protected _onResize(offset: TilePoint): void {
    if (!this.#dragStart) return;
    const { width, height } = resizedFrame(this.#dragStart, offset, {
      width: this.minWidth(),
      height: this.minHeight(),
    });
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
    this.place(this._placement() ? 'back' : 'full');
  }

  protected _onMenu({ value }: MenuItem): void {
    const command = value as WindowCommand;
    if (command === 'close') this.closed.emit();
    else if (command === 'minimize') this.minimized.emit();
    else if (command === 'roll') this.collapsed.set(!this.collapsed());
    else this.place(command);
  }

  #putBack(): void {
    if (!this.#restoreFrame) return;
    this.#setFrame(withinReach(this.#restoreFrame, this.#desktopSize()));
    this.#restoreFrame = null;
    this._placement.set(null);
  }

  #unlessFullscreen(tiles: number): string | null {
    return this.fullscreen() ? null : tileLength(tiles);
  }

  #tileSize(): number {
    return tileGeometry(readPitch(this.#host), this.#env.devicePixelRatio()).cssTile;
  }

  #desktopSize(): DesktopSize {
    return this.#manager?.size() ?? NO_DESKTOP;
  }

  #fitTo(desktop: DesktopSize): void {
    const placed = placedFrame(this._placement() ?? 'full', desktop);
    if (!placed) return;
    this.#setFrame(this._placement() ? placed : withinReach(this.#frame(), desktop));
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
