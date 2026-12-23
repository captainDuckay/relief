import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefRadioGroup, ReliefSwitch, ReliefText } from '../../../lib/relief';
import { Assistance } from '../machine/machine';
import { ZOOM_OPTIONS } from './constants';

@Component({
  selector: 'app-assistance-settings',
  imports: [ReliefRadioGroup, ReliefSwitch, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './assistance-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class AssistanceSettings {
  protected readonly _assistance = inject(Assistance);
  protected readonly _zoomOptions = ZOOM_OPTIONS;

  protected _setZoom(times: string): void {
    this._assistance.zoom.set(Number(times));
  }
}
