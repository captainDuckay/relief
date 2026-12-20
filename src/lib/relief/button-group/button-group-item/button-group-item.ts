import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  signal,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { drawButtonGroupItem, itemRadii } from '../functions';
import { ButtonGroupOption } from '../models';

/** One button of a connected group. The group owns the choice and the press. */
@Component({
  selector: 'button[rl-button-group-item]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'chosen()',
    '(pointerenter)': '_hovered.set(true)',
    '(pointerleave)': '_hovered.set(false)',
    '(focus)': '_onFocus($event)',
    '(blur)': '_focusVisible.set(false)',
  },
  templateUrl: './button-group-item.html',
  styleUrl: './button-group-item.css',
})
export class ReliefButtonGroupItem {
  readonly option = input.required<ButtonGroupOption>();
  /** Width in pixels, as the group lays it out. */
  readonly width = input.required<number>();
  readonly chosen = input(false);
  readonly pressed = input(false);
  readonly first = input(false);
  readonly last = input(false);

  protected readonly _hovered = signal(false);
  protected readonly _focusVisible = signal(false);

  protected _onFocus(event: FocusEvent): void {
    this._focusVisible.set((event.target as HTMLElement).matches(':focus-visible'));
  }

  protected readonly _bitmap = computed(() =>
    drawButtonGroupItem({
      label: this.option().label,
      icon: this.option().icon,
      width: this.width(),
      radii: itemRadii(this.chosen(), this.first(), this.last()),
      solid: this.chosen() || this.pressed(),
      hovered: this._hovered(),
      focusVisible: this._focusVisible(),
    }),
  );
}
