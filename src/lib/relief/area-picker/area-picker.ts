import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { tileGeometry } from '../core/functions';
import { ReliefInteraction } from '../core/interaction';
import { measureInTiles } from '../core/measure';
import { ClientPoint } from '../core/models';
import { readPitch } from '../core/painter';
import { ReliefText } from '../text/text';
import { nudgeOffset, tileLength, tileOffset } from '../window/functions';
import { TilePoint } from '../window/models';
import { ReliefTileDrag } from '../window/tile-drag';
import { ReliefAreaFrame } from './area-frame/area-frame';
import { AREA_FINE_STEP_TILES, AREA_HANDLES, AREA_STEP_TILES, LABEL_ROOM_TILES } from './constants';
import {
  areaBetween,
  areaSize,
  isWorthPicking,
  middleArea,
  movedArea,
  pulledArea,
} from './functions';
import { ScreenArea } from './models';
import { AreaHandle } from './types';

/**
 * Picks a part of the screen, for a picture of it. It lies over everything in
 * the element it is put in. Drag across the screen for a new area, drag
 * inside it to move it, or pull a side or a corner. With the keyboard the
 * arrows move it, Shift and the arrows resize it, and Alt makes the steps
 * small. Enter or a double-click takes it; Escape leaves.
 */
@Component({
  selector: 'rl-area-picker',
  imports: [ReliefInteraction, ReliefAreaFrame, ReliefText, ReliefTileDrag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.enter)': '_take($event)',
    '(keydown.escape)': 'cancelled.emit()',
  },
  templateUrl: './area-picker.html',
  styleUrl: './area-picker.css',
})
export class ReliefAreaPicker {
  /** The area in tiles; null picks the middle of the screen. */
  readonly area = model<ScreenArea | null>(null);
  /** Takes the focus as soon as it shows. */
  readonly takesFocus = input(true, { transform: booleanAttribute });
  /** Enter or a double-click: this is the area. */
  readonly taken = output<ScreenArea>();
  readonly cancelled = output<void>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #env = inject(ReliefEnvironment);
  readonly #screen = measureInTiles(this.#host, this.#env);
  private readonly inside = viewChild<ElementRef<HTMLElement>>('inside');

  protected readonly _handles = AREA_HANDLES;
  protected readonly _tiles = tileLength;
  /** The area as it is now: `area`, or the middle of the screen before one is picked. */
  readonly picked = computed(() => {
    const screen = this.#screen();
    return screen[0] ? (this.area() ?? middleArea(screen)) : null;
  });
  protected readonly _size = computed(() => {
    const area = this.picked();
    this.#env.version();
    return area ? areaSize(area, this.#tileSize() * this.#env.devicePixelRatio()) : '';
  });
  /** Under the area, or in it when there is no room below. */
  protected readonly _sizeInside = computed(() => {
    const area = this.picked();
    return !!area && area.y + area.height + LABEL_ROOM_TILES > this.#screen()[1];
  });

  #start: ScreenArea | null = null;
  #from: TilePoint = { x: 0, y: 0 };

  /** The area shows once the screen is measured. */
  readonly #focusesAtOnce = effect(() => {
    if (this.takesFocus()) this.focus();
  });

  /** Moves focus to the area, for the keyboard. */
  focus(): void {
    this.inside()?.nativeElement.focus();
  }

  protected _onDrawStart(press: ClientPoint): void {
    const { left, top } = this.#host.getBoundingClientRect();
    this.#from = tileOffset({ clientX: left, clientY: top }, press, this.#tileSize());
  }

  protected _onDraw(offset: TilePoint): void {
    const to = { x: this.#from.x + offset.x, y: this.#from.y + offset.y };
    const area = areaBetween(this.#from, to, this.#screen());
    if (isWorthPicking(area)) this.area.set(area);
  }

  protected _onGrab(): void {
    this.#start = this.picked();
  }

  protected _onMove(by: TilePoint): void {
    if (this.#start) this.area.set(movedArea(this.#start, by, this.#screen()));
  }

  protected _onPull(handle: AreaHandle, by: TilePoint): void {
    if (this.#start) this.area.set(pulledArea(this.#start, handle, by, this.#screen()));
  }

  protected _onKey(event: KeyboardEvent): void {
    const direction = nudgeOffset(event.key, false);
    const area = this.picked();
    if (!direction || !area) return;
    event.preventDefault();
    const step = event.altKey ? AREA_FINE_STEP_TILES : AREA_STEP_TILES;
    const by = { x: Math.sign(direction.x) * step, y: Math.sign(direction.y) * step };
    this.area.set(
      event.shiftKey
        ? pulledArea(area, 'se', by, this.#screen())
        : movedArea(area, by, this.#screen()),
    );
  }

  protected _take(event?: Event): void {
    event?.preventDefault();
    const area = this.picked();
    if (area) this.taken.emit(area);
  }

  #tileSize(): number {
    return tileGeometry(readPitch(this.#host), this.#env.devicePixelRatio()).cssTile;
  }
}
