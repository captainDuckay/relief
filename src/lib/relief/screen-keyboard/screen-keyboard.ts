import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { ReliefCard } from '../card/card';
import { ReliefEnvironment } from '../core/environment';
import { tileGeometry } from '../core/functions';
import { measureInTiles } from '../core/measure';
import { readPitch } from '../core/painter';
import { FINGER_PX, KEY_GAP_TILES, REPEAT_DELAY, REPEAT_INTERVAL } from './constants';
import { keyRows, keySize, nextShift, screenLayout } from './functions';
import { ScreenKey } from './models';
import { ReliefScreenKey } from './screen-key/screen-key';
import { KeyboardLayer, ShiftState } from './types';

/** Tiles the card keeps around the keys. */
const CARD_ROOM = 16;

/**
 * A keyboard on the screen, for a finger, a pen, a mouse or a switch. It
 * tells which key was typed and never takes focus from what is being typed
 * in. Shift counts for one letter; pressed twice it stays. A key is at least
 * as high as a finger needs, whatever size the tiles are.
 */
@Component({
  selector: 'rl-screen-keyboard',
  imports: [ReliefCard, ReliefScreenKey],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    'aria-label': 'Screen keyboard',
    '(mousedown)': '$event.preventDefault()',
    '(contextmenu)': '$event.preventDefault()',
    '(document:pointerup)': '_release()',
    '(document:pointercancel)': '_release()',
  },
  templateUrl: './screen-keyboard.html',
  styleUrl: './screen-keyboard.css',
})
export class ReliefScreenKeyboard {
  /** The keyboard layout: `us`, `gb`, `dk`, `no` or `se`. English for any other. */
  readonly layout = input('us');
  /** A key was typed, by its name in `KeyboardEvent.key`. */
  readonly typed = output<string>();
  readonly hidden = output<void>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #env = inject(ReliefEnvironment);
  readonly #room = measureInTiles(this.#host, this.#env);

  protected readonly _gap = KEY_GAP_TILES;
  protected readonly _layer = signal<KeyboardLayer>('letters');
  protected readonly _shift = linkedSignal<KeyboardLayer, ShiftState>({
    source: this._layer,
    computation: () => 'off',
  });
  readonly #layout = computed(() => screenLayout(this.layout()));
  protected readonly _rows = computed(() => keyRows(this.#layout(), this._layer(), this._shift()));
  protected readonly _size = computed(() => {
    const [width] = this.#room();
    this.#env.version();
    if (!width) return null;
    const { cssTile } = tileGeometry(readPitch(this.#host), this.#env.devicePixelRatio());
    return keySize(width - CARD_ROOM, this.#layout(), Math.ceil(FINGER_PX / cssTile));
  });

  #timer: ReturnType<typeof setTimeout> | undefined;
  #hasRepeated = false;

  readonly #stopsRepeating = inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));

  protected _press(key: ScreenKey, event: PointerEvent): void {
    this.#hasRepeated = false;
    if (!key.repeats || event.button !== 0) return;
    const again = () => {
      this.#hasRepeated = true;
      this.typed.emit(key.key);
      this.#timer = setTimeout(again, REPEAT_INTERVAL);
    };
    this.#timer = setTimeout(again, REPEAT_DELAY);
  }

  protected _release(): void {
    clearTimeout(this.#timer);
  }

  protected _use(key: ScreenKey): void {
    if (this.#hasRepeated) {
      this.#hasRepeated = false;
      return;
    }
    switch (key.action) {
      case 'shift':
        return this._shift.update(this._layer() === 'letters' ? nextShift : this.#otherSigns);
      case 'layer':
        return this._layer.update((layer) => (layer === 'letters' ? 'signs' : 'letters'));
      case 'hide':
        return this.hidden.emit();
      case 'type':
        this.typed.emit(key.key);
        if (this._shift() === 'once') this._shift.set('off');
    }
  }

  readonly #otherSigns = (shift: ShiftState): ShiftState => (shift === 'off' ? 'locked' : 'off');
}
