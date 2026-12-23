import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { paperClip } from '../../core/paper';
import { ReliefButton } from '../../button/button';
import { ICON_SIZE } from '../../core/constants';
import { icon } from '../../core/icons';
import { ReliefProgramPicture } from '../../program-picture/program-picture';
import { ReliefTiles } from '../../tiles/tiles';
import { SLIDE_IN_MS } from '../constants';
import { drawNotificationCard } from '../functions';
import { ReliefNotification } from '../models';

const ELEVATION = 2;

/** One notification: a raised card that slides in, with a close box. */
@Component({
  selector: 'li[rl-notification-card]',
  imports: [ReliefTiles, ReliefButton, ReliefProgramPicture],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--rl-notification-slide-in]': '_slideIn' },
  templateUrl: './notification-card.html',
  styleUrl: './notification-card.css',
})
export class ReliefNotificationCard {
  readonly note = input.required<ReliefNotification>();
  /** The card's width in tiles. */
  readonly width = input.required<number>();
  /** The close box was pressed. */
  readonly dismissed = output<void>();
  /** The card itself was pressed. */
  readonly opened = output<void>();
  /** The id of the action whose button was pressed. */
  readonly acted = output<string>();

  protected readonly _pictureSize = ICON_SIZE;
  protected readonly _fallback = computed(() => icon(this.note().icon ?? 'apps'));
  protected readonly _elevation = ELEVATION;
  protected readonly _slideInMs = SLIDE_IN_MS;
  protected readonly _slideIn = `${SLIDE_IN_MS}ms`;
  protected readonly _bitmap = computed(() => drawNotificationCard(this.note(), this.width()));
  protected readonly _paperClip = computed(() => paperClip(this._bitmap()));
}
