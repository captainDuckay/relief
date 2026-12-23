import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { drawButton } from '../button/functions';
import { ReliefInteraction } from '../core/interaction';
import { parseCombo, spokenCombo } from '../shortcuts/functions';
import { ReliefShortcuts } from '../shortcuts/shortcuts';
import { ReliefTiles } from '../tiles/tiles';
import { isDistinct, pressedKeys } from './functions';

const NO_KEYS = 'None';
const WAITING = 'Type the keys';
const NOT_DISTINCT = 'Hold Ctrl or Alt too';

/**
 * A button that shows the keys of a shortcut and takes new ones. Pressed, it
 * waits for the next combination and reports it with `recorded`. Escape keeps
 * the keys there were and Backspace clears them. A letter alone is typing,
 * not a shortcut, so then it asks for a modifier too.
 */
@Component({
  selector: 'button[rl-key-recorder]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    '[attr.aria-label]': '_spoken()',
    '[attr.aria-pressed]': '_recording()',
    '[attr.disabled]': 'disabled() ? "" : null',
    '(click)': '_start()',
    '(blur)': '_stop()',
    '(keydown)': '_onKey($event)',
  },
  templateUrl: './key-recorder.html',
  styleUrl: './key-recorder.css',
})
export class ReliefKeyRecorder {
  /** What the keys do. Required: the keys alone say nothing to a screen reader. */
  readonly label = input.required<string>();
  /** The combination there is now, such as `mod+shift+z`; empty for none. */
  readonly keys = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The new combination, or an empty one when it was cleared. */
  readonly recorded = output<string>();

  readonly #shortcuts = inject(ReliefShortcuts);
  readonly #state = inject(ReliefInteraction);

  protected readonly _recording = signal(false);
  readonly #hint = signal(WAITING);

  readonly #shown = computed(() => {
    if (this._recording()) return this.#hint();
    return this.keys() ? this.#shortcuts.format(this.keys()) : NO_KEYS;
  });
  protected readonly _spoken = computed(() => {
    if (this._recording()) return `${this.label()}. ${this.#hint()}. Escape keeps the old ones.`;
    const keys = this.keys()
      ? spokenCombo(parseCombo(this.keys()), this.#shortcuts.platform())
      : 'no keys';
    return `${this.label()}, ${keys}`;
  });
  protected readonly _bitmap = computed(() =>
    drawButton({
      label: this.#shown(),
      icon: null,
      variant: this._recording() ? 'filled' : 'outlined',
      size: 'sm',
      pressed: this.#state.pressed(),
      hovered: this.#state.hovered(),
      focusVisible: this.#state.focusVisible(),
      disabled: this.disabled(),
    }),
  );

  protected _start(): void {
    this.#hint.set(WAITING);
    this._recording.set(true);
  }

  protected _stop(): void {
    this._recording.set(false);
  }

  protected _onKey(event: KeyboardEvent): void {
    if (!this._recording()) return;
    const keys = pressedKeys(event, this.#shortcuts.platform());
    if (keys === 'tab' || keys === 'shift+tab') return this._stop();
    event.preventDefault();
    event.stopPropagation();
    if (keys === null || event.repeat) return;
    if (keys === 'escape') return this._stop();
    if (keys === 'backspace') return this.#record('');
    if (isDistinct(keys)) this.#record(keys);
    else this.#hint.set(NOT_DISTINCT);
  }

  #record(keys: string): void {
    this._stop();
    this.recorded.emit(keys);
  }
}
