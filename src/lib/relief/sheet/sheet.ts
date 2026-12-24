import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefCard } from '../card/card';
import { CardVariant } from '../card/types';
import { ReliefText } from '../text/text';
import { ReliefSheetGrip } from './sheet-grip/sheet-grip';
import { SheetSide } from './types';

const LEAVE_MS = 200;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const CARD_VARIANT: Record<SheetSide, CardVariant> = {
  bottom: 'sheet',
  end: 'side-sheet',
  start: 'drawer',
};

/**
 * A sheet: a panel that slides in from the bottom edge, or the end edge as
 * `side="end"` (or `"start"`, for a modal navigation drawer), over a
 * dithered plane. It is the native modal `<dialog>`, so focus is held inside
 * and Escape closes it. A bottom sheet can be dragged down by its grip and
 * let go to close.
 */
@Component({
  selector: 'dialog[rl-sheet]',
  imports: [ReliefCard, ReliefText, ReliefSheetGrip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'rl-dialog',
    autofocus: '',
    tabindex: '-1',
    '[attr.data-side]': 'side()',
    '[class.leaving]': '_leaving()',
    '[attr.aria-label]': 'title()',
    '[style.--rl-sheet-width]': '_width()',
    '[style.--rl-sheet-leave]': '_leaveDuration',
    '(cancel)': '_onCancel($event)',
    '(close)': 'open.set(false)',
    '(click)': '_onBackdropClick($event)',
  },
  templateUrl: './sheet.html',
  styleUrl: './sheet.css',
})
export class ReliefSheet {
  readonly open = model(false);
  readonly title = input('');
  readonly side = input<SheetSide>('bottom');
  /** Width in tiles; a bottom sheet is centred, a side sheet hugs its edge. */
  readonly widthInTiles = input(220, { alias: 'width', transform: numberAttribute });

  protected readonly _card = viewChild.required(ReliefCard);

  readonly #dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;

  protected readonly _leaveDuration = `${LEAVE_MS}ms`;
  protected readonly _cardVariant = computed(() => CARD_VARIANT[this.side()]);
  protected readonly _width = computed(() => `calc(var(--rl-u) * ${this.widthInTiles()})`);
  protected readonly _leaving = signal(false);
  protected readonly _drag = signal<number | null>(null);
  protected readonly _translate = computed(() => {
    const drag = this._drag();
    return drag === null ? null : `0 ${drag}px`;
  });

  readonly #syncOpen = effect(() => {
    const dialog = this.#dialog;
    if (this.open() && !dialog.open) {
      this._leaving.set(false);
      dialog.showModal();
      this._card().replay();
    } else if (!this.open() && dialog.open && !this._leaving()) {
      this.#leave(dialog);
    }
  });

  readonly #closeAfterLeaving = effect((onCleanup) => {
    if (!this._leaving()) return;
    const dialog = this.#dialog;
    const timer = setTimeout(() => {
      dialog.close();
      this._leaving.set(false);
      this._drag.set(null);
    }, LEAVE_MS);
    onCleanup(() => clearTimeout(timer));
  });

  protected _onCancel(event: Event): void {
    event.preventDefault();
    this.open.set(false);
  }

  protected _onBackdropClick(event: MouseEvent): void {
    if (event.target === this.#dialog) this.open.set(false);
  }

  #leave(dialog: HTMLDialogElement): void {
    if (matchMedia(REDUCED_MOTION_QUERY).matches) dialog.close();
    else this._leaving.set(true);
  }
}
