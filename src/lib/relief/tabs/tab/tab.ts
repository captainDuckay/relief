import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { drawTab } from '../functions';
import { TabItem } from '../models';

/** One tab of an `rl-tabs` bar. Only the active tab takes Tab. */
@Component({
  selector: 'button[rl-tab]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    role: 'tab',
    '[attr.aria-selected]': 'active()',
    '[tabIndex]': 'active() ? 0 : -1',
    '(pointerenter)': '_hovered.set(true)',
    '(pointerleave)': '_hovered.set(false)',
    '(focus)': '_onFocus()',
    '(blur)': '_focusVisible.set(false)',
  },
  templateUrl: './tab.html',
  styleUrl: './tab.css',
})
export class ReliefTab {
  readonly tab = input.required<TabItem>();
  readonly active = input(false, { transform: booleanAttribute });

  protected readonly _hovered = signal(false);
  protected readonly _focusVisible = signal(false);
  protected readonly _bitmap = computed(() =>
    drawTab({
      tab: this.tab(),
      active: this.active(),
      hovered: this._hovered(),
      focusVisible: this._focusVisible(),
    }),
  );

  readonly #host = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  /** Focuses the tab and shows its focus ring, as after a key press. */
  focusFromKeyboard(): void {
    this.#host.focus();
    this._focusVisible.set(true);
  }

  protected _onFocus(): void {
    this._focusVisible.set(this.#host.matches(':focus-visible'));
  }
}
