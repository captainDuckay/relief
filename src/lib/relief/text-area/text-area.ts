import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { ReliefTiles } from '../tiles/tiles';
import {
  indexAtPoint,
  layoutLines,
  lineBoxOf,
  lineOf,
  offsetInLine,
  textAreaBitmap,
  verticalTarget,
} from './functions';

const MIN_WIDTH = 40;
const CARET_BLINK_MS = 530;
const LINE_EDGE_KEYS: Record<string, 'start' | 'end'> = { Home: 'start', End: 'end' };
const LINE_STEP_KEYS: Record<string, -1 | 1> = { ArrowUp: -1, ArrowDown: 1 };

/**
 * A text area for writing several lines: the text is drawn in tiles and
 * wraps at word boundaries; the caret blinks a tile wide and a selection is
 * inverted. Underneath is a native textarea, so typing, IME, undo, the
 * clipboard and screen readers all work as usual; clicks, drags and the
 * up and down arrows follow the tiled layout.
 */
@Component({
  selector: 'rl-text-area',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(pointerdown)': '_onPointerDown($event)',
    '(pointermove)': '_onPointerMove($event)',
    '(pointerup)': '_endDrag()',
  },
  templateUrl: './text-area.html',
  styleUrl: './text-area.css',
})
export class ReliefTextArea {
  readonly value = model('');
  readonly label = input.required<string>();
  readonly placeholder = input('');
  /** The fewest lines it shows; it grows with its text. */
  readonly rows = input(4, { transform: numberAttribute });

  private readonly native = viewChild.required<ElementRef<HTMLTextAreaElement>>('native');
  private readonly tiles = viewChild(ReliefTiles);

  readonly #injector = inject(Injector);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #space = measureInTiles(this.#host, inject(ReliefEnvironment));
  readonly #focused = signal(false);
  readonly #selection = signal<readonly [number, number]>([0, 0]);
  readonly #caret = signal(0);
  readonly #caretOn = signal(true);
  #dragging = false;
  #dragAnchor = 0;
  /** The x the caret aims for when moving up and down. */
  #goalX: number | null = null;

  readonly #blinking = effect((onCleanup) => {
    const timer = setInterval(() => this.#caretOn.update((on) => !on), CARET_BLINK_MS);
    onCleanup(() => clearInterval(timer));
  });

  readonly #width = computed(() => Math.max(MIN_WIDTH, this.#space()[0]));
  readonly #lines = computed(() => layoutLines(this.value(), this.#width()));

  protected readonly _caretLine = computed(() =>
    lineBoxOf(this.#lines(), this.#caret(), this.rows()),
  );
  protected readonly _bitmap = computed(() =>
    textAreaBitmap({
      width: this.#width(),
      rows: this.rows(),
      lines: this.#lines(),
      placeholder: this.placeholder(),
      empty: !this.value(),
      focused: this.#focused(),
      selection: this.#selection(),
      caretOn: this.#caretOn(),
    }),
  );

  protected _onInput(): void {
    this.value.set(this.native().nativeElement.value);
    this.#goalX = null;
    this.#syncSelection();
    this.#revealCaret();
  }

  protected _onFocus(): void {
    this.#focused.set(true);
    this.#syncSelection();
  }

  protected _onBlur(): void {
    this.#focused.set(false);
  }

  /** Catches up with a selection the browser changed by itself; selecting everything scrolls nowhere. */
  protected _followSelection(): void {
    const [start, end] = this.#selection();
    this.#syncSelection();
    const [newStart, newEnd] = this.#selection();
    const changed = newStart !== start || newEnd !== end;
    const everything = newStart === 0 && newEnd === this.value().length;
    if (this.#focused() && changed && !everything) this.#revealCaret();
  }

  protected _onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    const field = this.native().nativeElement;
    field.focus({ preventScroll: true });
    const at = this.#indexAt(event);
    this.#dragAnchor = event.shiftKey ? field.selectionStart : at;
    field.setSelectionRange(Math.min(this.#dragAnchor, at), Math.max(this.#dragAnchor, at));
    this.#host.setPointerCapture?.(event.pointerId);
    this.#dragging = true;
    this.#goalX = null;
    this.#syncSelection();
  }

  protected _onPointerMove(event: PointerEvent): void {
    if (!this.#dragging) return;
    this.#selectBetween(this.#dragAnchor, this.#indexAt(event));
    this.#syncSelection();
  }

  protected _endDrag(): void {
    this.#dragging = false;
  }

  /** Home, End and the up and down arrows follow the tiled lines, not the hidden field's. */
  protected _onKey(event: KeyboardEvent): void {
    if (event.repeat) this._followSelection();
    const edge = LINE_EDGE_KEYS[event.key];
    const step = LINE_STEP_KEYS[event.key];
    if (edge && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      this.#toLineEdge(edge, event.shiftKey);
    } else if (step) {
      event.preventDefault();
      this.#toNextLine(step, event.shiftKey);
    } else if (event.key !== 'Shift') {
      this.#goalX = null;
    }
  }

  #toLineEdge(edge: 'start' | 'end', extend: boolean): void {
    const lines = this.#lines();
    const line = lines[lineOf(lines, this.#head())];
    this.#moveHead(line[edge], extend);
    this.#goalX = null;
  }

  #toNextLine(step: -1 | 1, extend: boolean): void {
    const lines = this.#lines();
    const head = this.#head();
    this.#goalX ??= offsetInLine(lines[lineOf(lines, head)], head);
    this.#moveHead(verticalTarget(lines, head, step, this.#goalX, this.value().length), extend);
  }

  #head(): number {
    const field = this.native().nativeElement;
    return field.selectionDirection === 'backward' ? field.selectionStart : field.selectionEnd;
  }

  #moveHead(target: number, extend: boolean): void {
    const field = this.native().nativeElement;
    if (extend) {
      const anchor =
        field.selectionDirection === 'backward' ? field.selectionEnd : field.selectionStart;
      this.#selectBetween(anchor, target);
    } else {
      field.setSelectionRange(target, target);
    }
    this.#syncSelection();
    this.#revealCaret();
  }

  #syncSelection(): void {
    const field = this.native().nativeElement;
    this.#selection.set([field.selectionStart, field.selectionEnd]);
    this.#caret.set(this.#head());
    this.#caretOn.set(true);
  }

  /** Scrolls the caret's line into view, once the field has moved to it. */
  #revealCaret(): void {
    const field = this.native().nativeElement;
    afterNextRender(
      { read: () => field.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }) },
      { injector: this.#injector },
    );
  }

  #selectBetween(anchor: number, head: number): void {
    this.native().nativeElement.setSelectionRange(
      Math.min(anchor, head),
      Math.max(anchor, head),
      head < anchor ? 'backward' : 'forward',
    );
  }

  #indexAt(event: PointerEvent): number {
    const { x, y } = this.tiles()?.pixelAt(event) ?? { x: 0, y: 0 };
    return indexAtPoint(this.#lines(), x, y);
  }
}
