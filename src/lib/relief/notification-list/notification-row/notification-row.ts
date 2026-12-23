import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ICON_SIZE } from '../../core/constants';
import { icon } from '../../core/icons';
import { ReliefIcon } from '../../icon/icon';
import { ReliefIconButton } from '../../icon-button/icon-button';
import { ReliefNotification } from '../../notifications/models';
import { ReliefProgramPicture } from '../../program-picture/program-picture';
import { ReliefText } from '../../text/text';

/** One notification in the list. */
@Component({
  selector: 'li[rl-notification-row]',
  imports: [ReliefIcon, ReliefIconButton, ReliefProgramPicture, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-row.html',
  styleUrl: './notification-row.css',
})
export class ReliefNotificationRow {
  readonly note = input.required<ReliefNotification>();
  readonly removed = output<void>();

  protected readonly _pictureSize = ICON_SIZE;
  protected readonly _icon = computed(() => this.note().icon ?? 'apps');
  protected readonly _fallback = computed(() => icon(this._icon()));
}
