import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { bigIcon } from '../core/big-icons';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefText } from '../text/text';
import { ReliefTiles } from '../tiles/tiles';
import { AlertKind } from './types';

/**
 * An alert: a small modal with a picture of how serious it is, a message,
 * and buttons in the `[rl-alert-actions]` slot, the default one last.
 * `note` informs, `caution` asks before something that cannot be undone,
 * `stop` says something could not be done.
 */
@Component({
  selector: 'rl-alert',
  imports: [ReliefDialog, ReliefText, ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './alert.html',
  styleUrl: './alert.css',
})
export class ReliefAlert {
  readonly open = model(false);
  readonly kind = input<AlertKind>('note');
  /** The alert's heading, shown above the message. */
  readonly title = input('Alert');
  readonly message = input('');
  readonly detail = input('');
  readonly width = input(190, { transform: numberAttribute });

  protected readonly _glyph = computed(() => bigIcon(this.kind()));
}
