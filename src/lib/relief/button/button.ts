import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { IconName } from '../core/icons';
import { ReliefInteraction } from '../core/interaction';
import { ReliefTiles } from '../tiles/tiles';
import { ELEVATED_ELEVATION } from './constants';
import { drawButton } from './functions';
import { ButtonSize, ButtonVariant } from './types';

/**
 * A push button. Pressing it inverts its tiles and presses them flat into
 * the plane; hovering lifts them a little higher.
 */
@Component({
  selector: 'button[rl-button], a[rl-button]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'rl-button',
    '[attr.disabled]': 'disabled() && _isButton ? "" : null',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[class.disabled]': 'disabled()',
  },
  templateUrl: './button.html',
  styleUrl: './button.css',
})
export class ReliefButton {
  readonly label = input('');
  readonly variant = input<ButtonVariant>('outlined');
  readonly size = input<ButtonSize>('md');
  /** An icon before the label. */
  readonly icon = input<IconName | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly #state = inject(ReliefInteraction);
  protected readonly _isButton =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'BUTTON';

  protected readonly _elevation = computed(() =>
    this.variant() === 'elevated' ? ELEVATED_ELEVATION : 1,
  );

  protected readonly _bitmap = computed(() =>
    drawButton({
      label: this.label(),
      variant: this.variant(),
      size: this.size(),
      icon: this.icon(),
      pressed: this.#state.pressed(),
      hovered: this.#state.hovered(),
      focusVisible: this.#state.focusVisible(),
      disabled: this.disabled(),
    }),
  );
}
