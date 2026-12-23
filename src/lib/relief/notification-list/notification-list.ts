import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ReliefNotification } from '../notifications/models';
import { ReliefText } from '../text/text';
import { ReliefNotificationRow } from './notification-row/notification-row';

/**
 * Notifications that have come and gone, to read again later: a plain list
 * for a panel, newest first, each with a button that takes it off. The cards
 * that slide in when they come are `rl-notifications`.
 */
@Component({
  selector: 'rl-notification-list',
  imports: [ReliefText, ReliefNotificationRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-list.html',
  styleUrl: './notification-list.css',
})
export class ReliefNotificationList {
  readonly items = input<readonly ReliefNotification[]>([]);
  readonly label = input('Earlier notifications');
  /** Shown when there are none. */
  readonly emptyText = input('Nothing new.');
  /** The id of the notification that was taken off the list. */
  readonly removed = output<string>();
}
