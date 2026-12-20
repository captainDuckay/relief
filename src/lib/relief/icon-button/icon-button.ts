import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { IconName } from '../core/icons';
import { ReliefInteraction } from '../core/interaction';
import { ReliefTiles } from '../tiles/tiles';
import { drawIconButton } from './functions';
import { IconButtonVariant } from './types';

/** A round button holding a single icon. Set `selected` to make it a toggle. */
@Component({
  selector: 'button[rl-icon-button]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'label()',
    '[attr.aria-pressed]': 'selected() === undefined ? null : selected()',
    '[attr.disabled]': 'disabled() ? "" : null',
  },
  templateUrl: './icon-button.html',
  styleUrl: './icon-button.css',
})
export class ReliefIconButton {
  readonly icon = input.required<IconName>();
  /** The accessible name. Required: an icon alone says nothing to a screen reader. */
  readonly label = input.required<string>();
  readonly variant = input<IconButtonVariant>('standard');
  /** When set, the button is a toggle and shows its state. */
  readonly selected = input<boolean | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly #state = inject(ReliefInteraction);

  protected readonly _bitmap = computed(() =>
    drawIconButton({
      icon: this.icon(),
      variant: this.variant(),
      selected: this.selected(),
      pressed: this.#state.pressed(),
      hovered: this.#state.hovered(),
      focusVisible: this.#state.focusVisible(),
      disabled: this.disabled(),
    }),
  );
}
