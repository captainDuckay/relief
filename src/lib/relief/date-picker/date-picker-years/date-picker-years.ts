import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  input,
  model,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { SHOWN_YEAR_SLOT, YEAR_KEY_STEPS, YEARS_PER_PAGE } from '../constants';
import { yearGridBitmap, yearPlacement, yearSlotForKey, yearsFrom } from '../functions';

/**
 * The date picker's year view: twelve years in a grid, the shown year a
 * solid pill, this year in an outline. Arrow keys move between years and
 * turn the page past either end; Escape closes it.
 */
@Component({
  selector: 'rl-date-picker-years',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', 'aria-label': 'Years', '(keydown)': '_onKey($event)' },
  templateUrl: './date-picker-years.html',
  styleUrl: './date-picker-years.css',
})
export class ReliefDatePickerYears {
  /** The first year on the page. */
  readonly page = model.required<number>();
  readonly shownYear = input.required<number>();
  readonly chosen = output<number>();
  readonly closed = output<void>();

  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('yearButton');

  protected readonly _thisYear = new Date().getFullYear();
  protected readonly _placements = Array.from({ length: YEARS_PER_PAGE }, (_, i) =>
    yearPlacement(i),
  );
  protected readonly _hovered = signal(0);
  protected readonly _focusRing = signal(0);
  protected readonly _years = computed(() => yearsFrom(this.page()));
  protected readonly _tabbableYear = computed(() =>
    this._years().includes(this.shownYear()) ? this.shownYear() : this._years()[0],
  );

  readonly #focusOnOpen = afterNextRender(() => this.#focusSlot(SHOWN_YEAR_SLOT));

  protected readonly _bitmap = computed(() =>
    yearGridBitmap({
      years: this._years(),
      shownYear: this.shownYear(),
      thisYear: this._thisYear,
      hovered: this._hovered(),
      focusRing: this._focusRing(),
    }),
  );

  protected _onFocus(event: FocusEvent, year: number): void {
    this._focusRing.set((event.target as HTMLElement).matches(':focus-visible') ? year : 0);
  }

  protected _onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closed.emit();
      return;
    }
    if (!(event.key in YEAR_KEY_STEPS)) return;
    event.preventDefault();
    const at = this.buttons().findIndex((b) => b.nativeElement === document.activeElement);
    const next = yearSlotForKey(Math.max(0, at), YEAR_KEY_STEPS[event.key]);
    if (next.pages) this.page.update((first) => first + next.pages * YEARS_PER_PAGE);
    requestAnimationFrame(() => this.#focusSlot(next.slot));
  }

  #focusSlot(slot: number): void {
    this.buttons()[slot]?.nativeElement.focus({ preventScroll: true });
  }
}
