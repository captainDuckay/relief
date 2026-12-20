import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import {
  ReliefButton,
  ReliefDialog,
  ReliefSurface,
  ReliefText,
  ReliefTone,
} from '../../../lib/relief';

@Component({
  selector: 'app-save-profile-dialog',
  imports: [ReliefButton, ReliefDialog, ReliefSurface, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './save-profile-dialog.html',
  styleUrl: './save-profile-dialog.css',
})
export class SaveProfileDialog {
  readonly tone = input.required<ReliefTone>();
  readonly open = model(false);
  readonly confirmed = output();
}
