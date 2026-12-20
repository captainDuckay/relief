import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  model,
  signal,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefIcon } from '../icon/icon';
import { ReliefText } from '../text/text';
import { SHOWN_YEAR_SLOT, YEARS_PER_PAGE } from './constants';
import { ReliefDatePickerDays } from './date-picker-days/date-picker-days';
import { ReliefDatePickerYears } from './date-picker-years/date-picker-years';
import { fromIso, startOfMonth } from './functions';
import { DatePickerMode, DatePickerView } from './types';

const NAV_LABELS: Record<DatePickerView, { previous: string; next: string }> = {
  days: { previous: 'Previous month', next: 'Next month' },
  years: { previous: 'Earlier years', next: 'Later years' },
};

/**
 * A month of days in a grid. The chosen day is a solid disc with its number
 * knocked out; today wears a ring. Arrow keys move by day and week, Page Up
 * and Page Down by month.
 *
 * As `mode="range"` it picks a start (`value`) and an `end`: the days
 * between lie on a light band, numbers haloed, and while the end is still
 * open the band follows the pointer in dust.
 *
 * The month heading opens a year view: twelve years in a grid, the shown
 * year a solid pill, this year in an outline.
 */
@Component({
  selector: 'rl-date-picker',
  imports: [ReliefText, ReliefIconButton, ReliefIcon, ReliefDatePickerDays, ReliefDatePickerYears],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './date-picker.html',
  styleUrl: './date-picker.css',
})
export class ReliefDatePicker implements FormValueControl<string> {
  /** The chosen date as yyyy-mm-dd, or '' for none. */
  readonly value = model('');
  /** In range mode, the last day of the range (yyyy-mm-dd), or '' while open. */
  readonly end = model('');
  readonly mode = input<DatePickerMode>('single');
  /** The locale for month and day names. */
  readonly locale = input('en');

  /** The first of the month shown: the chosen day's month until the picker is moved. */
  protected readonly _month = linkedSignal<string, Date>({
    source: this.value,
    computation: (value, previous) => previous?.value ?? startOfMonth(fromIso(value) ?? new Date()),
  });
  protected readonly _cursor = signal('');
  protected readonly _view = signal<DatePickerView>('days');
  /** The first year on the year page. */
  protected readonly _yearPage = signal(0);

  protected readonly _shownYear = computed(() => this._month().getFullYear());
  protected readonly _navLabels = computed(() => NAV_LABELS[this._view()]);
  protected readonly _monthLabel = computed(() =>
    this._month().toLocaleDateString(this.locale(), { month: 'long', year: 'numeric' }),
  );

  protected _toggleYears(): void {
    if (this._view() === 'years') {
      this._view.set('days');
      return;
    }
    this._yearPage.set(this._shownYear() - SHOWN_YEAR_SLOT);
    this._view.set('years');
  }

  protected _chooseYear(year: number): void {
    this._month.set(new Date(year, this._month().getMonth(), 1));
    this._view.set('days');
  }

  /** The arrows turn a month in the month view and a page in the year view. */
  protected _turn(step: -1 | 1): void {
    if (this._view() === 'years') {
      this._yearPage.update((first) => first + step * YEARS_PER_PAGE);
      return;
    }
    const month = this._month();
    this._month.set(new Date(month.getFullYear(), month.getMonth() + step, 1));
  }
}
