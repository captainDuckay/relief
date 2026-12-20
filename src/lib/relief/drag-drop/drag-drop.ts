import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import {
  cancelledMessage,
  cycle,
  droppedMessage,
  hitTest,
  overMessage,
  pickedUpMessage,
} from './functions';
import { ActiveDrag, DragItem, DragResult, DropTargetRegistration, DragPoint } from './models';
import { DragMode } from './types';

/** The id of the hidden text that tells keyboard users how to pick something up. */
export const DRAG_INSTRUCTIONS_ID = 'rl-drag-instructions';

const announcerAttribute = 'data-rl-drag-announcer';
const instructions = 'Press Space to pick up, then use the arrow keys to choose where it goes.';

/**
 * The drag in progress, the drop targets on the page, and a live region
 * that says what is happening. `[rlDraggable]` and `[rlDropTarget]` talk to
 * it; `rl-drag-layer` draws from it.
 */
@Injectable({ providedIn: 'root' })
export class ReliefDragDrop {
  readonly #document = inject(DOCUMENT);
  readonly #targets = signal<readonly DropTargetRegistration[]>([]);
  readonly #drag = signal<ActiveDrag | null>(null);
  readonly #over = signal<string | null>(null);
  readonly #layers = signal(0);
  readonly #announcer = this.#createAnnouncer();
  #pending: string[] = [];

  /** The drag in progress, or null. */
  readonly drag = this.#drag.asReadonly();
  /** The id of the target the drag is over, or null. */
  readonly over = this.#over.asReadonly();
  readonly overTarget = computed(
    () => this.#targets().find((t) => t.id() === this.#over()) ?? null,
  );
  /** Whether an `rl-drag-layer` is on the page to draw the drag. */
  readonly hasLayer = computed(() => this.#layers() > 0);

  /** Adds a drop target; call the returned function to take it away. */
  register(target: DropTargetRegistration): () => void {
    this.#targets.update((all) => [...all, target]);
    return () => {
      this.#targets.update((all) => all.filter((t) => t !== target));
      if (this.#over() === target.id()) this.#over.set(null);
    };
  }

  /** Counts a drag layer on the page; call the returned function when it goes. */
  attachLayer(): () => void {
    this.#layers.update((n) => n + 1);
    return () => this.#layers.update((n) => n - 1);
  }

  /** The targets that would take the item: never the item itself. */
  accepting(item: DragItem): DropTargetRegistration[] {
    return this.#targets().filter((t) => t.id() !== item.id && t.accepts(item));
  }

  canAccept(id: string): boolean {
    const drag = this.#drag();
    return !!drag && this.accepting(drag.item).some((t) => t.id() === id);
  }

  begin(item: DragItem, mode: DragMode, point: DragPoint): void {
    this.#drag.set({ item, mode, point });
    this.#over.set(null);
    this.announce(pickedUpMessage(item, this.accepting(item).length));
  }

  /** Follows the pointer and finds the target under it. */
  move(point: DragPoint): void {
    const drag = this.#drag();
    if (!drag) return;
    this.#drag.set({ ...drag, point });
    const boxes = this.accepting(drag.item).map((t) => ({
      id: t.id(),
      box: t.element.getBoundingClientRect(),
    }));
    this.#setOver(hitTest(point, boxes));
  }

  /** Moves to the next (or previous) target that takes the item, and returns it. */
  step(direction: 1 | -1): DropTargetRegistration | null {
    const drag = this.#drag();
    if (!drag) return null;
    const ids = this.accepting(drag.item).map((t) => t.id());
    this.#setOver(cycle(ids, this.#over(), direction));
    return this.overTarget();
  }

  /** Lets go: drops on the target under the drag, if any. */
  drop(): DragResult | null {
    const drag = this.#drag();
    if (!drag) return null;
    const target = this.overTarget();
    this.#reset();
    if (!target) {
      this.announce(cancelledMessage(drag.item));
      return { item: drag.item, target: null, mode: drag.mode };
    }
    target.drop(drag.item, drag.mode);
    this.announce(droppedMessage(drag.item, target.label()));
    return { item: drag.item, target: target.id(), mode: drag.mode };
  }

  cancel(): DragResult | null {
    const drag = this.#drag();
    if (!drag) return null;
    this.#reset();
    this.announce(cancelledMessage(drag.item));
    return { item: drag.item, target: null, mode: drag.mode };
  }

  /**
   * Says something to screen readers through the polite live region.
   * Messages within one task are read as one, so picking up and landing on
   * the first target are heard together.
   */
  announce(message: string): void {
    if (!this.#announcer) return;
    this.#pending.push(message);
    if (this.#pending.length > 1) return;
    queueMicrotask(() => {
      if (this.#announcer) this.#announcer.textContent = this.#pending.join(' ');
      this.#pending = [];
    });
  }

  #setOver(id: string | null): void {
    if (id === this.#over()) return;
    this.#over.set(id);
    const target = this.overTarget();
    if (target && this.#drag()?.mode === 'keyboard') this.announce(overMessage(target.label()));
  }

  #reset(): void {
    this.#drag.set(null);
    this.#over.set(null);
  }

  /** The hidden instructions and live region, shared by every app on the page. */
  #createAnnouncer(): HTMLElement | null {
    const doc = this.#document;
    if (!doc.body) return null;
    const existing = doc.querySelector<HTMLElement>(`[${announcerAttribute}]`);
    if (existing) return existing;
    const hint = doc.createElement('span');
    hint.id = DRAG_INSTRUCTIONS_ID;
    hint.className = 'rl-sr-only';
    hint.textContent = instructions;
    const region = doc.createElement('span');
    region.className = 'rl-sr-only';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute(announcerAttribute, '');
    doc.body.append(hint, region);
    return region;
  }
}
