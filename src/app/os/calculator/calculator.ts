import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { ReliefButton, ReliefText } from '../../../lib/relief';
import { DesktopSession } from '../session/desktop-session';
import { INITIAL_CALCULATOR, KEYPAD } from './constants';
import { calculatorKeyFor, pressed, withoutLastDigit } from './functions';
import { CalculatorKey } from './types';

const editableTargets = 'input, textarea, [contenteditable]';

@Component({
  selector: 'app-calculator',
  imports: [ReliefButton, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': '_onKey($event)' },
  templateUrl: './calculator.html',
  styleUrl: './calculator.css',
})
export class Calculator {
  readonly #session = inject(DesktopSession);

  protected readonly _keypad = KEYPAD;
  protected readonly _state = signal(INITIAL_CALCULATOR);

  protected _press(key: CalculatorKey): void {
    this._state.update((state) => pressed(state, key));
  }

  protected _onKey(event: KeyboardEvent): void {
    if (!this.#takesTyping(event)) return;
    if (event.key === 'Backspace') {
      event.preventDefault();
      this._state.update(withoutLastDigit);
      return;
    }
    const key = calculatorKeyFor(event.key);
    if (
      !key ||
      (event.key === 'Enter' && event.target instanceof HTMLButtonElement)
    )
      return;
    event.preventDefault();
    this._press(key);
  }

  #takesTyping(event: KeyboardEvent): boolean {
    const target = event.target instanceof Element ? event.target : null;
    return (
      !event.defaultPrevented &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !this.#session.locked() &&
      this.#session.front() === 'calculator' &&
      !target?.closest(editableTargets)
    );
  }
}
