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
import type { FormValueControl } from '@angular/forms/signals';
import { wrappedIndex } from '../core/functions';
import { ReliefTiles } from '../tiles/tiles';
import { arrowStep, drawSegmented, segmentLayout } from './functions';
import { SegmentOption } from './models';

/**
 * A row of mutually exclusive choices in one pill. The chosen segment fills
 * and shows a tick in place of its icon.
 */
@Component({
  selector: 'rl-segmented',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'radiogroup',
    '[attr.aria-label]': 'label() || null',
    '(keydown)': '_onKey($event)',
  },
  templateUrl: './segmented.html',
  styleUrl: './segmented.css',
})
export class ReliefSegmented implements FormValueControl<string> {
  readonly value = model('');
  readonly options = input<readonly SegmentOption[]>([]);
  readonly label = input('');

  protected readonly _hovered = signal(-1);
  protected readonly _focused = signal(-1);
  protected readonly _segments = viewChildren<ElementRef<HTMLButtonElement>>('segment');

  protected readonly _selectedIndex = computed(() =>
    this.options().findIndex((option) => option.value === this.value()),
  );
  /** The one segment Tab lands on: the chosen one, or the first while nothing is. */
  protected readonly _tabStop = computed(() => {
    const selected = this._selectedIndex();
    return selected >= 0 ? selected : this.value() === '' ? 0 : -1;
  });
  protected readonly _layout = computed(() => segmentLayout(this.options()));

  protected _onFocus(event: FocusEvent, index: number): void {
    this._focused.set((event.target as HTMLElement).matches(':focus-visible') ? index : -1);
  }

  protected _onKey(event: KeyboardEvent): void {
    const step = arrowStep(event.key);
    if (!step) return;
    event.preventDefault();
    const options = this.options();
    const next = wrappedIndex(Math.max(0, this._selectedIndex()), step, options.length);
    this.value.set(options[next].value);
    this._segments()[next]?.nativeElement.focus();
    this._focused.set(next);
  }

  protected readonly _bitmap = computed(() =>
    drawSegmented({
      options: this.options(),
      layout: this._layout(),
      selectedIndex: this._selectedIndex(),
      hoveredIndex: this._hovered(),
      focusedIndex: this._focused(),
    }),
  );
}
