import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CURSOR_HOTSPOTS } from '../core/constants';
import { CursorName, cursor } from '../core/icons';
import { ReliefTiles } from '../tiles/tiles';
import { snapToTiles } from './functions';

const TEXT_TARGETS =
  'input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, [contenteditable=""], [contenteditable=true]';
const CURSOR_ZONE_ATTRIBUTE = 'data-rl-cursor-zone';
/** The cursor floats on the highest plane, so it casts the longest shadow. */
const CURSOR_ELEVATION = 2.6;

/**
 * A pointer drawn in tiles, floating on the highest plane. Place it as the
 * last child of a positioned container; inside that container the system
 * pointer is hidden and this one takes over. It moves in whole tiles, like
 * everything else.
 *
 * Touch and pen input keep their own behaviour: the cursor only appears for
 * a mouse.
 */
@Component({
  selector: 'rl-cursor',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cursor.html',
  styleUrl: './cursor.css',
  host: {
    'aria-hidden': 'true',
    '[class.visible]': '_visible()',
  },
})
export class ReliefCursor {
  protected readonly _visible = signal(false);
  protected readonly _elevation = CURSOR_ELEVATION;
  protected readonly _tiles = viewChild.required(ReliefTiles);

  readonly #kind = signal<CursorName>('arrow');
  protected readonly _bitmap = computed(() => cursor(this.#kind()));

  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const zone = this.#host.parentElement;
      if (zone && matchMedia('(pointer: fine)').matches) this.#takeOver(zone);
    });
  }

  #takeOver(zone: HTMLElement): void {
    zone.setAttribute(CURSOR_ZONE_ATTRIBUTE, '');
    const move = (event: PointerEvent) => this.#follow(event, zone);
    const leave = () => this._visible.set(false);
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerdown', move);
    zone.addEventListener('pointerleave', leave);
    this.#destroyRef.onDestroy(() => {
      zone.removeAttribute(CURSOR_ZONE_ATTRIBUTE);
      zone.removeEventListener('pointermove', move);
      zone.removeEventListener('pointerdown', move);
      zone.removeEventListener('pointerleave', leave);
    });
  }

  #follow(event: PointerEvent, zone: HTMLElement): void {
    if (event.pointerType !== 'mouse') {
      this._visible.set(false);
      return;
    }
    const target = event.target as Element | null;
    const kind: CursorName = target?.closest(TEXT_TARGETS) ? 'text' : 'arrow';
    this.#kind.set(kind);
    const tile = this._tiles().tileSize();
    const rect = zone.getBoundingClientRect();
    const [hotspotX, hotspotY] = CURSOR_HOTSPOTS[kind];
    const x = snapToTiles(event.clientX - rect.left + zone.scrollLeft, tile, hotspotX);
    const y = snapToTiles(event.clientY - rect.top + zone.scrollTop, tile, hotspotY);
    this.#host.style.left = `${x}px`;
    this.#host.style.top = `${y}px`;
    this._visible.set(!document.querySelector('dialog[open]'));
  }
}
