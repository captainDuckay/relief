import { ChangeDetectionStrategy, Component, model, output, signal } from '@angular/core';
import { ReliefButton, ReliefSheet, ReliefTextField, ReliefTimePicker } from '../../../lib/relief';
import { EventDraft } from '../models';
import { DEFAULT_START } from './constants';

@Component({
  selector: 'app-new-event-sheet',
  imports: [ReliefButton, ReliefSheet, ReliefTextField, ReliefTimePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './new-event-sheet.html',
  styleUrl: './new-event-sheet.css',
})
export class NewEventSheet {
  readonly open = model(false);
  readonly added = output<EventDraft>();

  protected readonly _title = signal('');
  protected readonly _time = signal(DEFAULT_START);

  protected _add(): void {
    this.added.emit({ title: this._title(), time: this._time() });
    this.open.set(false);
    this._title.set('');
  }
}
