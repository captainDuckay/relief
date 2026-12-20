import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { ReliefDatePicker, ReliefFab, ReliefListItem } from '../../../lib/relief';
import { holidayText } from '../functions';
import { CalendarEvent } from '../models';
import { SettingLabel } from '../setting-label/setting-label';

@Component({
  selector: 'app-calendar-section',
  imports: [ReliefDatePicker, ReliefFab, ReliefListItem, SettingLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calendar-section.html',
  styleUrl: './calendar-section.css',
})
export class CalendarSection {
  readonly holidayStart = model.required<string>();
  readonly holidayEnd = model.required<string>();
  readonly events = input.required<readonly CalendarEvent[]>();
  readonly newEventRequested = output();

  protected readonly _holidayText = computed(() =>
    holidayText(this.holidayStart(), this.holidayEnd()),
  );
}
