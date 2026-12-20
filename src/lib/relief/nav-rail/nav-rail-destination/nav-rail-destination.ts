import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { drawNavDestination, navDestinationName } from '../functions';
import { NavDestination } from '../models';

/** One destination of an `nav[rl-nav-rail]`: an icon in a pill with its label below. */
@Component({
  selector: 'button[rl-nav-rail-destination]',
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
  templateUrl: './nav-rail-destination.html',
  styleUrl: './nav-rail-destination.css',
})
export class ReliefNavRailDestination {
  readonly destination = input.required<NavDestination>();
  readonly current = input(false, { transform: booleanAttribute });

  protected readonly _hovered = signal(false);
  protected readonly _focusVisible = signal(false);
  protected readonly _name = computed(() => navDestinationName(this.destination()));
  protected readonly _bitmap = computed(() =>
    drawNavDestination({
      destination: this.destination(),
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
