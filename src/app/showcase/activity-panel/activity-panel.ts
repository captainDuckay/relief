import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  ReliefBadge,
  ReliefIconButton,
  ReliefProgress,
  ReliefTabs,
  ReliefText,
  ReliefTooltip,
} from '../../../lib/relief';
import { ACTIVITY_TABS } from './constants';
import { activityMeters } from './functions';

@Component({
  selector: 'app-activity-panel',
  imports: [ReliefBadge, ReliefIconButton, ReliefProgress, ReliefTabs, ReliefText, ReliefTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'rl-stack', style: '--rl-gap: 7' },
  templateUrl: './activity-panel.html',
  styleUrl: './activity-panel.css',
})
export class ActivityPanel {
  protected readonly _tabs = ACTIVITY_TABS;
  protected readonly _period = signal('today');
  protected readonly _meters = computed(() => activityMeters(this._period()));
  protected readonly _playing = signal(true);
  protected readonly _liked = signal(false);
  protected readonly _starred = signal(true);
}
