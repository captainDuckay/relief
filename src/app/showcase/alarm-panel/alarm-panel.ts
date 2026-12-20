import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ReliefSwitch, ReliefText, ReliefTimePicker } from '../../../lib/relief';

@Component({
  selector: 'app-alarm-panel',
  imports: [ReliefSwitch, ReliefText, ReliefTimePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './alarm-panel.html',
  styleUrl: './alarm-panel.css',
})
export class AlarmPanel {
  protected readonly _time = signal('07:30');
  protected readonly _on = signal(true);
}
