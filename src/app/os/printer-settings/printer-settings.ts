import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefListItem, ReliefText } from '../../../lib/relief';
import { Printers } from '../machine/machine';

@Component({
  selector: 'app-printer-settings',
  imports: [ReliefListItem, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './printer-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class PrinterSettings {
  protected readonly _printers = inject(Printers);
}
