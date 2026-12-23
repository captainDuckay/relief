import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import { ReliefEnvironment } from '../core/environment';
import { IconName } from '../core/icons';
import { measureInTiles } from '../core/measure';
import { ClientPoint } from '../core/models';
import { ReliefTiles } from '../tiles/tiles';
import { CLEAR_MARGIN, CLEAR_SIZE, FRAME_HEIGHT, FRAME_TOP } from './constants';
import {
  caretScroll,
  easeOutCubic,
  fieldHeight,
  fieldInsets,
  maskedText,
  nearestBoundary,
  supportMessage,
  textFieldBitmap,
  wordAt,
} from './functions';
import { TextFieldType, TextFieldVariant, TextSelection } from './types';
import { lessMotion } from '../core/motion';

const MIN_FILL_WIDTH = 40;
const CARET_BLINK_MS = 530;
const LIFT_MS = 140;
/** Raised a little, the way a search bar floats over what it searches. */
const ELEVATION = { outlined: 1, search: 1.6, searchFocused: 2 } as const;

/**
 * An outlined text field. The label rests inside the frame and climbs into a
 * notch in the border, tile by tile, when the field is focused or filled.
 *
 * The real input sits invisibly on top, so typing, selection, autofill and
 * screen readers all behave natively; the tiles only draw what it holds.
 */
@Component({
  selector: 'rl-text-field',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.fill]': 'width() === 0',
    '[style.--rl-field-top.%]': '_inputTop()',
    '[style.--rl-field-height.%]': '_inputHeight()',
  },
  templateUrl: './text-field.html',
  styleUrl: './text-field.css',
})
export class ReliefTextField implements FormValueControl<string> {
  readonly value = model('');
  readonly label = input('');
  readonly placeholder = input('');
  readonly type = input<TextFieldType>('text');
  readonly autocomplete = input('');
  /** Width in tiles, or 0 to fill the space it is given. */
  readonly width = input(150, { transform: numberAttribute });
  readonly leadingIcon = input<IconName | null>(null);
  /**
   * `outlined` has a label that climbs into the border; `search` is a raised
   * pill with a magnifier, a placeholder instead of a label, and a clear box.
   */
  readonly variant = input<TextFieldVariant>('outlined');
  /** When set, the field drives a listbox with this id (combobox pattern). */
  readonly popupId = input('');
  readonly expanded = input(false, { transform: booleanAttribute });
  /** The id of the option the arrow keys are on. */
  readonly activeId = input('');
  /** Help shown under the field. */
  readonly hint = input('');
  /** An error message; shown instead of the hint. */
  readonly error = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });

  private readonly native = viewChild.required<ElementRef<HTMLInputElement>>('native');
  private readonly tiles = viewChild.required(ReliefTiles);

  protected readonly _supportId = `rl-field-support-${Math.random().toString(36).slice(2, 8)}`;

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  readonly #focused = signal(false);
  readonly #selection = signal<TextSelection>([0, 0]);
  readonly #caretOn = signal(true);
  /** 0 = label resting inside, 1 = label in the border. */
  readonly #lift = signal(0);
  #liftPlaced = false;
  #liftFrame = 0;
  #blinkTimer: ReturnType<typeof setInterval> | undefined;
  #dragging = false;
  #dragAnchor = 0;

  readonly #cleanup = inject(DestroyRef).onDestroy(() => {
    clearInterval(this.#blinkTimer);
    cancelAnimationFrame(this.#liftFrame);
  });

  readonly #liftWhenFocusedOrFilled = effect(() => {
    const target = this.#focused() || this.value().length > 0 ? 1 : 0;
    untracked(() => this.#moveLabel(target));
  });

  readonly #drawnWidth = computed(() =>
    this.width() > 0 ? this.width() : Math.max(MIN_FILL_WIDTH, this.#space()[0]),
  );
  protected readonly _search = computed(() => this.variant() === 'search');
  readonly #icon = computed(() => this.leadingIcon() ?? (this._search() ? 'search' : null));
  readonly #insets = computed(() => fieldInsets(this._search(), this.#icon() !== null));
  readonly #shownText = computed(() => maskedText(this.value(), this.type() === 'password'));
  readonly #scroll = computed(() => {
    const insets = this.#insets();
    const visible = this.#drawnWidth() - insets.text - insets.end;
    return caretScroll(this.#shownText(), this.#selection()[1], visible);
  });

  protected readonly _showError = computed(
    () => !!this.error() || (this.invalid() && this.touched() && this.errors().length > 0),
  );
  protected readonly _supportText = computed(() =>
    supportMessage(this.error(), this._showError(), this.errors(), this.hint()),
  );
  readonly #height = computed(() => fieldHeight(!!this._supportText()));
  protected readonly _inputTop = computed(() => (FRAME_TOP / this.#height()) * 100);
  protected readonly _inputHeight = computed(() => (FRAME_HEIGHT / this.#height()) * 100);
  protected readonly _clearBox = computed(() => this._search() && !!this.value());
  protected readonly _clearLeft = computed(() => {
    const width = this.#drawnWidth();
    return ((width - CLEAR_SIZE - CLEAR_MARGIN) / width) * 100;
  });
  protected readonly _clearWidth = computed(
    () => ((CLEAR_SIZE + CLEAR_MARGIN) / this.#drawnWidth()) * 100,
  );

  readonly elevation = computed(() => {
    if (!this._search()) return ELEVATION.outlined;
    return this.#focused() ? ELEVATION.searchFocused : ELEVATION.search;
  });

  protected readonly _bitmap = computed(() =>
    textFieldBitmap({
      width: this.#drawnWidth(),
      height: this.#height(),
      search: this._search(),
      focused: this.#focused(),
      error: this._showError(),
      disabled: this.disabled(),
      label: this.label(),
      lift: this.#lift(),
      icon: this.#icon(),
      insets: this.#insets(),
      text: this.#shownText(),
      placeholder: this.placeholder(),
      scroll: this.#scroll(),
      selection: this.#selection(),
      caretOn: this.#caretOn(),
      clearBox: this._clearBox(),
      support: this._supportText(),
    }),
  );

  /** Empties the field and keeps focus in it. */
  clear(): void {
    this.value.set('');
    const el = this.native().nativeElement;
    el.value = '';
    el.focus();
    this._syncSelection();
  }

  focus(): void {
    this.native().nativeElement.focus();
  }

  protected _onInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
    this._syncSelection();
  }

  protected _onFocus(): void {
    this.#focused.set(true);
    this._restartBlink();
    queueMicrotask(() => this._syncSelection());
  }

  protected _onBlur(): void {
    this.#focused.set(false);
    clearInterval(this.#blinkTimer);
  }

  protected _syncSelection(): void {
    const el = this.native().nativeElement;
    this.#selection.set([el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length]);
  }

  protected _restartBlink(): void {
    clearInterval(this.#blinkTimer);
    this.#caretOn.set(true);
    this.#blinkTimer = setInterval(() => this.#caretOn.update((on) => !on), CARET_BLINK_MS);
  }

  /**
   * The invisible input does not know Relief Sans, so pointer placement and
   * drag selection are done here, by the metrics of what is drawn.
   */
  protected _onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || event.pointerType === 'touch' || this.disabled()) return;
    const el = this.native().nativeElement;
    event.preventDefault();
    el.focus();
    if (event.detail >= 2) {
      el.setSelectionRange(...wordAt(this.value(), this.#indexAt(event)));
      this._syncSelection();
      return;
    }
    this.#dragAnchor = this.#indexAt(event);
    el.setSelectionRange(this.#dragAnchor, this.#dragAnchor);
    el.setPointerCapture?.(event.pointerId);
    this.#dragging = true;
    this._syncSelection();
    this._restartBlink();
  }

  protected _onPointerMove(event: PointerEvent): void {
    if (!this.#dragging) return;
    const at = this.#indexAt(event);
    this.native().nativeElement.setSelectionRange(
      Math.min(this.#dragAnchor, at),
      Math.max(this.#dragAnchor, at),
      at < this.#dragAnchor ? 'backward' : 'forward',
    );
    this._syncSelection();
  }

  protected _endDrag(): void {
    this.#dragging = false;
  }

  #indexAt(point: ClientPoint): number {
    const x = this.tiles().pixelAt(point).x - this.#insets().text + this.#scroll();
    return nearestBoundary(this.#shownText(), x);
  }

  #moveLabel(target: number): void {
    if (this.#liftPlaced && !lessMotion()) {
      this.#animateLift(target);
      return;
    }
    this.#liftPlaced = true;
    this.#lift.set(target);
  }

  #animateLift(target: number): void {
    cancelAnimationFrame(this.#liftFrame);
    const from = this.#lift();
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / LIFT_MS);
      this.#lift.set(from + (target - from) * easeOutCubic(t));
      if (t < 1) this.#liftFrame = requestAnimationFrame(step);
    };
    this.#liftFrame = requestAnimationFrame(step);
  }
}
