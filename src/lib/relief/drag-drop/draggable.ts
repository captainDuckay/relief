import {
  ComponentRef,
  DestroyRef,
  Directive,
  ElementRef,
  ViewContainerRef,
  booleanAttribute,
  inject,
  input,
  output,
} from '@angular/core';
import { DRAG_THRESHOLD_PX } from './constants';
import { DRAG_INSTRUCTIONS_ID, ReliefDragDrop } from './drag-drop';
import { ReliefDragLayer } from './drag-layer/drag-layer';
import { beyondThreshold } from './functions';
import { DragItem, DragResult, DragPoint } from './models';
import { DragMode } from './types';

const forwardKeys = new Set(['ArrowDown', 'ArrowRight']);
const backwardKeys = new Set(['ArrowUp', 'ArrowLeft']);
const dropKeys = new Set([' ', 'Enter']);
/** How long a held key may take to come back up before its keyup is no longer swallowed. */
const keyupWindowMs = 1000;

/**
 * Makes its host draggable. Drag it with a pointer, or focus it and press
 * Space to pick it up, move between the drop targets with the arrow keys
 * or Tab, and press Space or Enter to drop it there; Escape puts it back.
 * Each step is announced in a live region. Place an `rl-drag-layer` once
 * on the plane to draw the ghost and the highlight above everything; one
 * is made beside the host for the length of a drag when there is none.
 */
@Directive({
  selector: '[rlDraggable]',
  exportAs: 'rlDraggable',
  host: {
    '[attr.aria-describedby]': '_describedBy()',
    '[attr.data-rl-dragging]': '_dragging() ? "" : null',
    '[style.touch-action]': 'rlDraggableDisabled() ? null : "none"',
    '(pointerdown)': '_onPointerDown($event)',
    '(keydown)': '_onKeyDown($event)',
  },
})
export class ReliefDraggable {
  /** What is dragged. */
  readonly rlDraggable = input.required<DragItem>();
  readonly rlDraggableDisabled = input(false, { transform: booleanAttribute });
  readonly dragStarted = output<DragItem>();
  /** The drag ended: dropped on `target`, or cancelled when it is null. */
  readonly dragEnded = output<DragResult>();

  readonly #store = inject(ReliefDragDrop);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #container = inject(ViewContainerRef);
  #press: DragPoint | null = null;
  #layer: ComponentRef<ReliefDragLayer> | null = null;
  #stopListening: (() => void) | null = null;
  readonly #madeFocusable = new Set<HTMLElement>();

  readonly #cleanup = inject(DestroyRef).onDestroy(() => {
    if (this._dragging()) this.#finish(this.#store.cancel());
    this.#stopListening?.();
  });

  protected _dragging(): boolean {
    return this.#store.drag()?.item === this.rlDraggable();
  }

  protected _describedBy(): string | null {
    return this.rlDraggableDisabled() ? null : DRAG_INSTRUCTIONS_ID;
  }

  protected _onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || this.rlDraggableDisabled() || this.#store.drag()) return;
    this.#press = { x: event.clientX, y: event.clientY };
    const move = (e: PointerEvent) => this.#onPointerMove(e);
    const up = () => this.#onPointerUp();
    const cancel = () => this.#endPointer(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !this._dragging()) return;
      e.preventDefault();
      e.stopPropagation();
      this.#endPointer(false);
    };
    const doc = this.#host.ownerDocument;
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', up);
    doc.addEventListener('pointercancel', cancel);
    doc.addEventListener('keydown', key, true);
    this.#stopListening = () => {
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', up);
      doc.removeEventListener('pointercancel', cancel);
      doc.removeEventListener('keydown', key, true);
      this.#stopListening = null;
    };
  }

  #onPointerMove(event: PointerEvent): void {
    const point = { x: event.clientX, y: event.clientY };
    if (!this._dragging()) {
      if (!this.#press || !beyondThreshold(this.#press, point, DRAG_THRESHOLD_PX)) return;
      this.#begin('pointer', point);
    }
    event.preventDefault();
    this.#store.move(point);
  }

  #onPointerUp(): void {
    const dragged = this._dragging();
    this.#endPointer(true);
    if (dragged) this.#swallowNext('click');
  }

  #endPointer(drop: boolean): void {
    this.#stopListening?.();
    this.#press = null;
    if (!this._dragging()) return;
    this.#finish(drop ? this.#store.drop() : this.#store.cancel());
  }

  protected _onKeyDown(event: KeyboardEvent): void {
    const plainSpace =
      event.key === ' ' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    if (!plainSpace || this.rlDraggableDisabled() || this.#store.drag()) return;
    event.preventDefault();
    event.stopPropagation();
    this.#swallowNext('keyup');
    const box = this.#host.getBoundingClientRect();
    this.#begin('keyboard', { x: box.left + box.width / 2, y: box.top + box.height / 2 });
    this.#listenToKeyboard();
  }

  #listenToKeyboard(): void {
    const doc = this.#host.ownerDocument;
    const key = (event: KeyboardEvent) => {
      const step = this.#stepFor(event);
      if (step) this.#focusTarget(step);
      else if (dropKeys.has(event.key)) this.#endKeyboard(true);
      else if (event.key === 'Escape') this.#endKeyboard(false);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    doc.addEventListener('keydown', key, true);
    this.#stopListening = () => {
      doc.removeEventListener('keydown', key, true);
      this.#stopListening = null;
    };
  }

  #stepFor(event: KeyboardEvent): 1 | -1 | 0 {
    if (forwardKeys.has(event.key) || (event.key === 'Tab' && !event.shiftKey)) return 1;
    if (backwardKeys.has(event.key) || (event.key === 'Tab' && event.shiftKey)) return -1;
    return 0;
  }

  #focusTarget(direction: 1 | -1): void {
    const target = this.#store.step(direction);
    if (!target) return;
    const el = target.element;
    if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '-1');
      this.#madeFocusable.add(el);
    }
    el.focus({ preventScroll: true });
  }

  #endKeyboard(drop: boolean): void {
    this.#stopListening?.();
    this.#swallowNext('keyup');
    this.#finish(drop ? this.#store.drop() : this.#store.cancel());
    this.#host.focus({ preventScroll: true });
  }

  #begin(mode: DragMode, point: DragPoint): void {
    const item = this.rlDraggable();
    if (!this.#store.hasLayer()) this.#layer = this.#container.createComponent(ReliefDragLayer);
    this.#store.begin(item, mode, point);
    this.dragStarted.emit(item);
    if (mode === 'keyboard') this.#focusTarget(1);
  }

  #finish(result: DragResult | null): void {
    this.#layer?.destroy();
    this.#layer = null;
    for (const el of this.#madeFocusable) el.removeAttribute('tabindex');
    this.#madeFocusable.clear();
    if (result) this.dragEnded.emit(result);
  }

  /** Stops the event a finished gesture would otherwise send, such as the click after a drag. */
  #swallowNext(type: 'click' | 'keyup'): void {
    const doc = this.#host.ownerDocument;
    const swallow = (event: Event) => {
      if (type === 'keyup' && !dropKeys.has((event as KeyboardEvent).key)) return;
      event.preventDefault();
      event.stopPropagation();
      doc.removeEventListener(type, swallow, true);
    };
    doc.addEventListener(type, swallow, true);
    setTimeout(
      () => doc.removeEventListener(type, swallow, true),
      type === 'keyup' ? keyupWindowMs : 0,
    );
  }
}
