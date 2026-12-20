import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import { ReliefButton } from '../button/button';
import { ReliefCard } from '../card/card';
import { IconName } from '../core/icons';
import { ReliefIcon } from '../icon/icon';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefSurface } from '../surface/surface';
import { ReliefHueName } from '../surface/types';
import { ReliefText } from '../text/text';
import { snackbarTextWidth } from './functions';

const DEFAULT_DURATION_MS = 6000;

/**
 * A brief message on a plane of its own. Because hue belongs to the plane,
 * a snackbar can speak in a different colour without breaking the rule that
 * tiles never carry colour themselves.
 */
@Component({
  selector: 'rl-snackbar',
  imports: [ReliefSurface, ReliefCard, ReliefText, ReliefButton, ReliefIconButton, ReliefIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './snackbar.html',
  styleUrl: './snackbar.css',
})
export class ReliefSnackbar {
  readonly open = model(false);
  readonly message = input('');
  readonly actionLabel = input('');
  readonly icon = input<IconName | null>(null);
  readonly hue = input<ReliefHueName | number>('amber');
  /** Milliseconds before it leaves on its own. 0 keeps it until dismissed. */
  readonly duration = input(DEFAULT_DURATION_MS, { transform: numberAttribute });
  readonly action = output<void>();

  protected readonly _maxTextWidth = computed(() => snackbarTextWidth(this.message()));

  readonly #autoDismiss = effect((onCleanup) => {
    if (!this.open() || this.duration() <= 0) return;
    const timer = setTimeout(() => this.open.set(false), this.duration());
    onCleanup(() => clearTimeout(timer));
  });

  protected _onAction(): void {
    this.action.emit();
    this.open.set(false);
  }
}
