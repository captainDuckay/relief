import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { SettingLabel } from '../setting-label/setting-label';

@Component({
  selector: 'app-setting-row',
  imports: [SettingLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.tall]': 'tall()' },
  templateUrl: './setting-row.html',
  styleUrl: './setting-row.css',
})
export class SettingRow {
  readonly title = input.required<string>();
  readonly detail = input('');
  readonly tall = input(false, { transform: booleanAttribute });
}
