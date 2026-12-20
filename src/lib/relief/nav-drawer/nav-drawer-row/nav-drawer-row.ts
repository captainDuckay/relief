import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { drawDrawerRow, drawerDestinationName } from '../functions';
import { DrawerDestination } from '../models';

const CURRENT_ELEVATION = 1.4;

/** One destination of an `nav[rl-nav-drawer]`, as a full-width row. */
@Component({
  selector: 'button[rl-nav-drawer-row]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    '[attr.aria-current]': 'current() ? "page" : null',
    '(pointerenter)': '_hovered.set(true)',
    '(pointerleave)': '_hovered.set(false)',
    '(focus)': '_onFocus()',
    '(blur)': '_focusVisible.set(false)',
  },
  templateUrl: './nav-drawer-row.html',
  styleUrl: './nav-drawer-row.css',
})
export class ReliefNavDrawerRow {
  readonly destination = input.required<DrawerDestination>();
  /** Width in tiles. */
  readonly width = input.required({ transform: numberAttribute });
  readonly current = input(false, { transform: booleanAttribute });

  protected readonly _hovered = signal(false);
  protected readonly _focusVisible = signal(false);
  protected readonly _name = computed(() => drawerDestinationName(this.destination()));
  protected readonly _elevation = computed(() => (this.current() ? CURRENT_ELEVATION : 1));
  protected readonly _bitmap = computed(() =>
    drawDrawerRow({
      destination: this.destination(),
      width: this.width(),
      current: this.current(),
      hovered: this._hovered(),
      focusVisible: this._focusVisible(),
    }),
  );

  readonly #host = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  protected _onFocus(): void {
    this._focusVisible.set(this.#host.matches(':focus-visible'));
  }
}
