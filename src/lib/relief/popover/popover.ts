import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { ReliefCard } from '../card/card';
import { PopoverAlign } from './types';

const TRIGGER_SELECTOR = '[rl-popover-trigger]';

/**
 * A popover: a raised panel anchored to a trigger, for status menus such as
 * a control centre. Put the trigger in the `[rl-popover-trigger]` slot and
 * the panel's content inside. It closes when you click outside it or press
 * Escape, and hands focus back to the trigger.
 */
@Component({
  selector: 'rl-popover',
  imports: [ReliefCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.open]': 'open()',
    '[attr.data-align]': 'align()',
    '(click)': '_onClick($event)',
    '(keydown.escape)': '_close(true)',
    '(document:pointerdown)': '_onDocumentPointerDown($event)',
  },
  templateUrl: './popover.html',
  styleUrl: './popover.css',
})
export class ReliefPopover {
  readonly open = model(false);
  readonly label = input.required<string>();
  readonly align = input<PopoverAlign>('end');
  /** Width in tiles. */
  readonly width = input(140, { transform: numberAttribute });

  protected readonly _panelWidth = computed(() => `calc(var(--rl-u) * ${this.width()})`);

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly #announceOnTrigger = afterRenderEffect(() => {
    const open = this.open();
    const trigger = this.#trigger();
    trigger?.setAttribute('aria-haspopup', 'dialog');
    trigger?.setAttribute('aria-expanded', String(open));
  });

  protected _onClick(event: MouseEvent): void {
    if (this.#trigger()?.contains(event.target as Node)) this.open.update((open) => !open);
  }

  protected _onDocumentPointerDown(event: PointerEvent): void {
    if (this.open() && !this.#host.contains(event.target as Node)) this.open.set(false);
  }

  protected _close(refocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    if (refocus) this.#trigger()?.focus({ preventScroll: true });
  }

  #trigger(): HTMLElement | null {
    return this.#host.querySelector<HTMLElement>(TRIGGER_SELECTOR);
  }
}
