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
import { wrappedIndex } from '../core/functions';
import { ReliefButtonGroupItem } from './button-group-item/button-group-item';
import { arrowStep, squeezedWidths } from './functions';
import { ButtonGroupOption } from './models';

/**
 * A connected button group (Material 3 Expressive): separate buttons two
 * pixels apart, sharing one choice. The chosen one rounds into a pill.
 * Pressing a button widens it while its neighbours give way, so the row
 * keeps its length and the press is felt along it.
 */
@Component({
  selector: 'rl-button-group',
  imports: [ReliefButtonGroupItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    '[attr.aria-label]': 'label()',
    '(keydown)': '_onKey($event)',
    '(document:keyup)': '_pressed.set(-1)',
  },
  templateUrl: './button-group.html',
  styleUrl: './button-group.css',
})
export class ReliefButtonGroup {
  readonly options = input<readonly ButtonGroupOption[]>([]);
  readonly value = model('');
  readonly label = input.required<string>();

  protected readonly _pressed = signal(-1);
  protected readonly _items = viewChildren(ReliefButtonGroupItem, { read: ElementRef });
  protected readonly _widths = computed(() => squeezedWidths(this.options(), this._pressed()));

  /** A key press squeezes a button as a pointer press does; any key-up releases it. */
  protected _onKey(event: KeyboardEvent): void {
    const items = this._items().map((item) => item.nativeElement as HTMLButtonElement);
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (at >= 0 && (event.key === ' ' || event.key === 'Enter')) this._pressed.set(at);
    const step = arrowStep(event.key);
    if (!step || at < 0) return;
    event.preventDefault();
    items[wrappedIndex(at, step, items.length)].focus();
  }
}
