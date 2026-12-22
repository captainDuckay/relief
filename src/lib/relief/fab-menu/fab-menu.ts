import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { IconName } from '../core/icons';
import { wrappedIndex } from '../core/functions';
import { ReliefInteraction } from '../core/interaction';
import { FAB_ELEVATION } from '../fab/constants';
import { FabSize } from '../fab/types';
import { ReliefTiles } from '../tiles/tiles';
import { ReliefFabMenuItem } from './fab-menu-item/fab-menu-item';
import { drawFabMenuButton } from './functions';
import { FabMenuItem } from './models';

const CLOSE_BUTTON_ELEVATION = 1.6;

/**
 * A FAB menu: the floating button opens into a short stack of related
 * actions above it, each a pill that rises in after the one below. Open,
 * the button shrinks into a round close button where it stood.
 */
@Component({
  selector: 'rl-fab-menu',
  imports: [ReliefTiles, ReliefInteraction, ReliefFabMenuItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.open]': 'open()',
    '(keydown)': '_onKey($event)',
    '(document:pointerdown)': '_onDocumentPointer($event)',
  },
  templateUrl: './fab-menu.html',
  styleUrl: './fab-menu.css',
})
export class ReliefFabMenu {
  readonly icon = input<IconName>('plus');
  /** The accessible name of the button and of its menu. */
  readonly label = input.required<string>();
  readonly items = input<readonly FabMenuItem[]>([]);
  readonly size = input<FabSize>('lg');
  readonly open = model(false);
  readonly selected = output<FabMenuItem>();

  protected readonly _active = signal(-1);
  protected readonly _fabState = viewChild.required<ReliefInteraction>('fabState');
  protected readonly _fab = viewChild.required<ElementRef<HTMLButtonElement>>('fab');
  protected readonly _itemButtons = viewChildren(ReliefFabMenuItem, { read: ElementRef });
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly _fabElevation = computed(() => {
    if (this.open()) return CLOSE_BUTTON_ELEVATION;
    return this._fabState().pressed() ? 1 : FAB_ELEVATION;
  });

  protected readonly _fabBitmap = computed(() =>
    drawFabMenuButton({
      icon: this.icon(),
      size: this.size(),
      open: this.open(),
      focusVisible: this._fabState().focusVisible(),
    }),
  );

  protected _onDocumentPointer(event: PointerEvent): void {
    if (this.open() && !this.#host.nativeElement.contains(event.target as Node))
      this.open.set(false);
  }

  /** Opening hands focus to the nearest action, the bottom one. */
  protected _toggle(): void {
    if (this.open()) return this.#close();
    this.open.set(true);
    requestAnimationFrame(() => {
      if (this.open()) this.#focus(this.items().length - 1);
    });
  }

  protected _choose(item: FabMenuItem): void {
    this.selected.emit(item);
    this.#close();
  }

  protected _onKey(event: KeyboardEvent): void {
    if (!this.open()) return;
    const count = this.items().length;
    const last = count - 1;
    const at = this._itemButtons().findIndex((b) => b.nativeElement === document.activeElement);
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        return this.#close();
      case 'ArrowUp':
        event.preventDefault();
        return this.#focus(wrappedIndex(Math.max(at, 0), -1, count));
      case 'ArrowDown':
        event.preventDefault();
        if (at === last) {
          this._active.set(-1);
          return this._fab().nativeElement.focus();
        }
        return this.#focus(at + 1);
    }
  }

  #close(): void {
    this.open.set(false);
    this._active.set(-1);
    this._fab().nativeElement.focus({ preventScroll: true });
  }

  #focus(index: number): void {
    if (!this.items().length) return;
    this._itemButtons()[index]?.nativeElement.focus({ preventScroll: true });
    this._active.set(index);
  }
}
