import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  model,
  viewChildren,
} from '@angular/core';
import { MAX_HOUR, MAX_MINUTE, TIME_FIELDS } from '../constants';
import { boxPlacement, fieldValue, formatTime, pad2, parseTime, withField } from '../functions';
import { TimeDrafts, TimeField } from '../types';

const FIELD_MAX: Record<TimeField, number> = { hours: MAX_HOUR, minutes: MAX_MINUTE };
const DIGITS_PER_FIELD = 2;

/**
 * The time picker's typed entry: a real input over each readout box that
 * takes digits directly. Two digits of hour move on to the minutes, as you
 * would on a clock radio. The picker draws what is typed.
 */
@Component({
  selector: 'rl-time-picker-entry',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './time-picker-entry.html',
  styleUrl: './time-picker-entry.css',
})
export class ReliefTimePickerEntry {
  /** The time as HH:MM, 24-hour. */
  readonly value = model.required<string>();
  readonly drafts = model.required<TimeDrafts>();
  /** The box being typed in, or -1. */
  readonly editing = model(-1);

  private readonly boxes = viewChildren<ElementRef<HTMLInputElement>>('box');

  protected readonly _fields = TIME_FIELDS;
  protected readonly _placements = TIME_FIELDS.map((_, i) => boxPlacement(i, true));
  protected readonly _labels: Record<TimeField, string> = {
    hours: 'Hours, 0 to 23',
    minutes: 'Minutes, 0 to 59',
  };

  readonly #time = computed(() => parseTime(this.value()));

  protected _onType(event: Event, slot: number): void {
    const box = event.target as HTMLInputElement;
    const digits = box.value.replace(/\D/g, '').slice(0, DIGITS_PER_FIELD);
    box.value = digits;
    this.#setDraft(slot, digits);
    const field = TIME_FIELDS[slot];
    if (digits) {
      const n = Math.min(FIELD_MAX[field], Number(digits));
      this.value.set(formatTime(withField(this.#time(), field, n)));
    }
    if (field === 'hours' && digits.length === DIGITS_PER_FIELD)
      this.boxes()[slot + 1]?.nativeElement.focus();
  }

  protected _onBlur(slot: number): void {
    this.editing.set(-1);
    this.#setDraft(slot, pad2(fieldValue(this.#time(), TIME_FIELDS[slot])));
  }

  #setDraft(slot: number, text: string): void {
    const next = [...this.drafts()];
    next[slot] = text;
    this.drafts.set([next[0], next[1]]);
  }
}
