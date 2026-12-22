import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { paperClip } from '../../core/paper';
import { ReliefTiles } from '../../tiles/tiles';
import {
  drawMenuPanel,
  isChoosable,
  menuButtonIndex,
  menuLayout,
  menuMoveFor,
  menuRows,
  moveMenuIndex,
} from '../functions';
import { MenuItem } from '../models';
import { MenuDismissal } from '../types';

/**
 * The open panel of a menu: its items drawn in tiles, with a native button
 * laid over each one. The arrow keys, Home and End move between the items
 * that can be chosen; Enter or Space chooses one. The owner positions it.
 */
@Component({
  selector: 'div[rl-menu-panel]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'menu',
    '[attr.aria-label]': 'label()',
    '(keydown)': '_onKeydown($event)',
  },
  templateUrl: './menu-panel.html',
  styleUrl: './menu-panel.css',
})
export class ReliefMenuPanel {
  readonly items = input.required<readonly MenuItem[]>();
  readonly label = input.required<string>();
  readonly elevation = input(1.6, { transform: numberAttribute });
  readonly revealDuration = input(260, { transform: numberAttribute });
  /** Emits the item chosen. */
  readonly chosen = output<MenuItem>();
  /** Emits when Escape or Tab leaves the panel without a choice. */
  readonly dismissed = output<MenuDismissal>();

  protected readonly _itemButtons = viewChildren<ElementRef<HTMLButtonElement>>('itemButton');
  protected readonly _active = signal(-1);
  protected readonly _rows = computed(() => menuRows(this.items(), this.#layout()));
  protected readonly _bitmap = computed(() =>
    drawMenuPanel(this.items(), this._active(), this.#layout()),
  );
  protected readonly _paperClip = computed(() => paperClip(this._bitmap()));

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #layout = computed(() => menuLayout(this.items()));

  /** Moves keyboard focus to the item at `index`, and marks it active. */
  focusItem(index: number): void {
    if (index < 0) return;
    this._itemButtons()[menuButtonIndex(this.items(), index)]?.nativeElement.focus();
    this._active.set(index);
  }

  /** Moves keyboard focus to the panel itself, with no item active. */
  focus(): void {
    this._active.set(-1);
    this.#host.focus();
  }

  protected _choose(index: number): void {
    const item = this.items()[index];
    if (isChoosable(item)) this.chosen.emit(item);
  }

  protected _onKeydown(event: KeyboardEvent): void {
    const move = menuMoveFor(event.key);
    if (move) {
      event.preventDefault();
      this.focusItem(moveMenuIndex(this.items(), this._active(), move));
      return;
    }
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        return this.dismissed.emit('escape');
      case 'Tab':
        return this.dismissed.emit('tab');
      case 'Enter':
      case ' ':
        event.preventDefault();
        return this._choose(this._active());
    }
  }
}
