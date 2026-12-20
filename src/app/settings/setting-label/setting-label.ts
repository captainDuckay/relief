import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { ReliefText } from '../../../lib/relief';

@Component({
  selector: 'app-setting-label',
  imports: [ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './setting-label.html',
  styleUrl: './setting-label.css',
})
export class SettingLabel {
  readonly title = input.required<string>();
  readonly detail = input('');
  readonly fill = input(false, { transform: booleanAttribute });
}
