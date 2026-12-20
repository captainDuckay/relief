import { DestroyRef, Directive, ElementRef, computed, inject, input, output } from '@angular/core';
import { ReliefDragDrop } from './drag-drop';
import { DragItem, DropEvent, DropTargetRegistration } from './models';
import { DropTargetState } from './types';

/**
 * Makes its host a place to drop `[rlDraggable]` items. While something is
 * dragged over it, `rl-drag-layer` frames it in tiles and the host carries
 * `data-rl-drop="over"`; any target that would take the item carries
 * `data-rl-drop="ready"`.
 */
@Directive({
  selector: '[rlDropTarget]',
  exportAs: 'rlDropTarget',
  host: { '[attr.data-rl-drop]': '_state()' },
})
export class ReliefDropTarget {
  /** The target's id, reported with each drop. */
  readonly rlDropTarget = input.required<string>();
  /** Which items it takes; all of them by default. */
  readonly rlDropAccepts = input<(item: DragItem) => boolean>(() => true);
  /** What the live region calls it; its accessible name or text by default. */
  readonly rlDropLabel = input('');
  readonly dropped = output<DropEvent>();

  readonly #store = inject(ReliefDragDrop);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly #registration = (() => {
    const registration: DropTargetRegistration = {
      id: () => this.rlDropTarget(),
      label: () => this.#label(),
      element: this.#host,
      accepts: (item) => this.rlDropAccepts()(item),
      drop: (item, mode) => this.dropped.emit({ item, target: this.rlDropTarget(), mode }),
    };
    inject(DestroyRef).onDestroy(this.#store.register(registration));
    return registration;
  })();

  protected readonly _state = computed<DropTargetState>(() => {
    const id = this.rlDropTarget();
    if (this.#store.over() === id) return 'over';
    return this.#store.canAccept(id) ? 'ready' : null;
  });

  #label(): string {
    return (
      this.rlDropLabel() ||
      this.#host.getAttribute('aria-label') ||
      this.#host.textContent?.trim() ||
      this.rlDropTarget()
    );
  }
}
