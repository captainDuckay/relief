import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ReliefButton, ReliefProgress, ReliefText } from '../../../lib/relief';
import { Software } from '../machine/machine';
import { updateLine } from './functions';

@Component({
  selector: 'app-update-settings',
  imports: [ReliefText, ReliefButton, ReliefProgress],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './update-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class UpdateSettings {
  protected readonly _software = inject(Software);
  protected readonly _line = computed(() =>
    updateLine(this._software.state(), this._software.updates().length),
  );
}
