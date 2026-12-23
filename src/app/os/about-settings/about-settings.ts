import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefText } from '../../../lib/relief';
import { Software } from '../machine/machine';

@Component({
  selector: 'app-about-settings',
  imports: [ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './about-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class AboutSettings {
  protected readonly _software = inject(Software);
}
