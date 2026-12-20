import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  model,
  signal,
  viewChildren,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import {
  calendarDays,
  dayCellSize,
  dayForKey,
  dayGridBitmap,
  fromIso,
  isBetween,
  pickInRange,
  sameMonth,
  startOfMonth,
  toIso,
  weekRows,
} from '../functions';
import { DatePickerMode } from '../types';

/**
 * The date picker's month of days. Arrow keys move by day and week, Page Up
 * and Page Down by month, carrying the shown month with them.
 */
@Component({
  selector: 'rl-date-picker-days',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': '_onKey($event)' },
  templateUrl: './date-picker-days.html',
  styleUrl: './date-picker-days.css',
})
export class ReliefDatePickerDays {
  /** The first of the month shown. */
  readonly month = model.required<Date>();
  readonly value = model('');
  readonly end = model('');
  readonly mode = input<DatePickerMode>('single');
  readonly locale = input('en');
  /** The day the keyboard is on, kept by the picker so it survives the year view. */
  readonly cursor = model('');

  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('dayButton');

  protected readonly _today = toIso(new Date());
  protected readonly _hovered = signal('');
  protected readonly _focusRing = signal('');

  readonly #rows = computed(() => weekRows(this.month()));
  protected readonly _days = computed(() => calendarDays(this.month(), this.locale()));
  protected readonly _cellSize = computed(() => dayCellSize(this.#rows()));

  /** The day that holds keyboard focus: the cursor or chosen day if shown, else today, else the first. */
  protected readonly _focusIso = computed(() => {
    const days = this._days();
    const wanted = this.cursor() || this.value();
    return days.some((d) => d.iso === wanted)
      ? wanted
      : (days.find((d) => d.iso === this._today)?.iso ?? days[0]?.iso);
  });

  protected readonly _bitmap = computed(() =>
    dayGridBitmap({
      days: this._days(),
      rows: this.#rows(),
      range: this.mode() === 'range',
      start: this.value(),
      end: this.end(),
      today: this._today,
      hovered: this._hovered(),
      focusRing: this._focusRing(),
    }),
  );

  protected _inRange(day: string): boolean {
    return this.mode() === 'range' && isBetween(day, this.value(), this.end());
  }

  protected _choose(day: string): void {
    this.cursor.set(day);
    if (this.mode() === 'single') {
      this.value.set(day);
      return;
    }
    const next = pickInRange({ start: this.value(), end: this.end() }, day);
    this.value.set(next.start);
    this.end.set(next.end);
  }

  protected _onFocus(event: FocusEvent, day: string): void {
    this._focusRing.set((event.target as HTMLElement).matches(':focus-visible') ? day : '');
  }

  protected _onKey(event: KeyboardEvent): void {
    const current = fromIso(this._focusIso() ?? this._today) ?? new Date();
    const next = dayForKey(current, event.key);
    if (!next) return;
    event.preventDefault();
    const iso = toIso(next);
    this.cursor.set(iso);
    if (!sameMonth(next, this.month())) this.month.set(startOfMonth(next));
    requestAnimationFrame(() => {
      const index = this._days().findIndex((d) => d.iso === iso);
      this.buttons()[index]?.nativeElement.focus();
    });
  }
}
