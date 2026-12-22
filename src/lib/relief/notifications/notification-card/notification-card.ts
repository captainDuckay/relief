import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { paperClip } from '../../core/paper';
import { ReliefTiles } from '../../tiles/tiles';
import { SLIDE_IN_MS } from '../constants';
import { drawNotificationCard } from '../functions';
import { ReliefNotification } from '../models';

const ELEVATION = 2;

/** One notification: a raised card that slides in, with a close box. */
@Component({
  selector: 'li[rl-notification-card]',
  imports: [ReliefTiles],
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

  protected readonly _elevation = ELEVATION;
  protected readonly _slideInMs = SLIDE_IN_MS;
  protected readonly _slideIn = `${SLIDE_IN_MS}ms`;
  protected readonly _bitmap = computed(() => drawNotificationCard(this.note(), this.width()));
  protected readonly _paperClip = computed(() => paperClip(this._bitmap()));
}
