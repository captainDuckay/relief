import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefTiles } from '../tiles/tiles';
import { MAX_HOUR, MAX_MINUTE, TIME_FIELDS } from './constants';
import {
  boxPlacement,
  dialPlacement,
  easeInOutQuad,
  fieldValue,
  formatTime,
  handFor,
  interpolateHand,
  pad2,
  parseTime,
  shortestTurn,
  timeAtPoint,
  timePickerBitmap,
  withField,
} from './functions';
import { ClockTime, HandPosition } from './models';
import { TimeDrafts, TimeField, TimeFocus } from './types';
import { ReliefTimePickerEntry } from './time-picker-entry/time-picker-entry';

const FIELD_MAX: Record<TimeField, number> = { hours: MAX_HOUR, minutes: MAX_MINUTE };
const ARROW_STEPS: Record<string, number> = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
};
const PAGE_DIRECTIONS: Record<string, number> = { PageUp: 1, PageDown: -1 };
const PAGE_STEPS: Record<TimeField, number> = { hours: 3, minutes: 5 };
const SWEEP_BASE_MS = 160;
const SWEEP_MS_PER_RADIAN = 60;
/** The pause after the hour is set by pointer before the dial moves on to the minutes. */
const ADVANCE_TO_MINUTES_MS = 180;

/**
 * A clock face. Hours sit on two rings, the afternoon on the inner one in
 * Relief Micro; the chosen number is a solid disc with the figure knocked
 * out, joined to the centre by a one-tile hand that sweeps when it moves.
 * Drag the hand, or use the arrow keys on the focused dial. The keyboard
 * button swaps the dial for typing: the readout boxes take digits directly.
 */
@Component({
  selector: 'rl-time-picker',
  imports: [ReliefTiles, ReliefIconButton, ReliefTimePickerEntry],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', '[attr.aria-label]': 'label()' },
  templateUrl: './time-picker.html',
  styleUrl: './time-picker.css',
})
export class ReliefTimePicker implements FormValueControl<string> {
  /** The time as HH:MM, 24-hour. */
  readonly value = model('09:41');
  readonly label = input('Time');

  private readonly dial = viewChild<ElementRef<HTMLElement>>('dial');
  private readonly faceTiles = viewChild.required(ReliefTiles);

  protected readonly _fields = TIME_FIELDS;
  protected readonly _boxPlacements = TIME_FIELDS.map((_, i) => boxPlacement(i, false));
  protected readonly _dialPlacement = dialPlacement();
  /** The field the dial sets. */
  protected readonly _field = signal<TimeField>('hours');
  protected readonly _focused = signal<TimeFocus>('');
  /** Typing instead of the dial. */
  protected readonly _entry = signal(false);
  protected readonly _drafts = signal<TimeDrafts>(['', '']);
  protected readonly _editing = signal(-1);

  readonly #time = computed(() => parseTime(this.value()));
  protected readonly _fieldValue = computed(() => fieldValue(this.#time(), this._field()));
  protected readonly _fieldMax = computed(() => FIELD_MAX[this._field()]);
  protected readonly _boxLabels = computed<Record<TimeField, string>>(() => ({
    hours: `Hours, ${this.#time().hour}`,
    minutes: `Minutes, ${this.#time().minute}`,
  }));

  /** Where the hand is drawn; it sweeps towards the value rather than jumping. */
  readonly #hand = signal<HandPosition>(handFor('hours', parseTime(this.value())));
  #handPlaced = false;
  #sweepFrame = 0;
  #dragging = false;

  readonly #cleanup = inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.#sweepFrame));

  readonly #followValue = effect(() => {
    const target = handFor(this._field(), this.#time());
    untracked(() => this.#moveHand(target));
  });

  protected readonly _bitmap = computed(() => {
    const entry = this._entry();
    const editing = this._editing();
    return timePickerBitmap({
      time: this.#time(),
      entry,
      active: entry ? (TIME_FIELDS[editing] ?? null) : this._field(),
      drafts: this._drafts(),
      editing,
      focused: this._focused(),
      hand: this.#hand(),
    });
  });

  protected _toggleEntry(): void {
    const { hour, minute } = this.#time();
    this._drafts.set([pad2(hour), pad2(minute)]);
    this._entry.update((entry) => !entry);
  }

  protected _onFocus(event: FocusEvent, what: TimeField | 'dial'): void {
    this._focused.set((event.target as HTMLElement).matches(':focus-visible') ? what : '');
  }

  protected _onKey(event: KeyboardEvent): void {
    const field = this._field();
    const step = ARROW_STEPS[event.key] ?? (PAGE_DIRECTIONS[event.key] ?? 0) * PAGE_STEPS[field];
    if (step) {
      event.preventDefault();
      this.#set(withField(this.#time(), field, this._fieldValue() + step));
    } else if (event.key === 'Enter' && field === 'hours') {
      event.preventDefault();
      this._field.set('minutes');
    }
  }

  protected _onPointerDown(event: PointerEvent): void {
    const dial = this.dial()?.nativeElement;
    if (event.button !== 0 || !dial) return;
    event.preventDefault();
    dial.focus({ preventScroll: true });
    dial.setPointerCapture?.(event.pointerId);
    this.#dragging = true;
    this.#pick(event);
  }

  protected _onPointerMove(event: PointerEvent): void {
    if (this.#dragging) this.#pick(event);
  }

  protected _onPointerUp(): void {
    if (!this.#dragging) return;
    this.#dragging = false;
    if (this._field() === 'hours')
      setTimeout(() => this._field.set('minutes'), ADVANCE_TO_MINUTES_MS);
  }

  protected _onPointerCancel(): void {
    this.#dragging = false;
  }

  #set(time: ClockTime): void {
    this.value.set(formatTime(time));
  }

  #pick(event: PointerEvent): void {
    const { x, y } = this.faceTiles().pixelAt(event);
    this.#set(timeAtPoint(this._field(), x, y, this.#time()));
  }

  #moveHand(target: HandPosition): void {
    const jump =
      !this.#handPlaced || this.#dragging || matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.#handPlaced = true;
    if (!jump) {
      this.#sweep(target);
      return;
    }
    cancelAnimationFrame(this.#sweepFrame);
    this.#hand.set(target);
  }

  #sweep(target: HandPosition): void {
    cancelAnimationFrame(this.#sweepFrame);
    const from = this.#hand();
    const turn = shortestTurn(from.angle, target.angle);
    const start = performance.now();
    const duration = SWEEP_BASE_MS + Math.abs(turn) * SWEEP_MS_PER_RADIAN;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      this.#hand.set(interpolateHand(from, turn, target, easeInOutQuad(t)));
      if (t < 1) this.#sweepFrame = requestAnimationFrame(step);
    };
    this.#sweepFrame = requestAnimationFrame(step);
  }
}
