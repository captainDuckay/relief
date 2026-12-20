import { ChangeDetectionStrategy, Component, model, signal } from '@angular/core';
import { ReliefButton, ReliefListItem, ReliefSheet, ReliefSwitch } from '../../../lib/relief';

@Component({
  selector: 'app-account-sheet',
  imports: [ReliefButton, ReliefListItem, ReliefSheet, ReliefSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-sheet.html',
  styleUrl: './account-sheet.css',
})
export class AccountSheet {
  readonly open = model(false);

  protected readonly _sync = signal(true);
}
