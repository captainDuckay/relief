import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { columnsOf, gridIndex, gridMoveFor } from '../app-launcher/functions';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefText } from '../text/text';
import { ReliefTextField } from '../text-field/text-field';
import { afterClosing, foundWindows } from './functions';
import { OverviewWindow } from './models';
import { ReliefWindowCard } from './window-card/window-card';

/**
 * Every open window, over the whole screen, the one used last first. Typing
 * narrows them and Enter goes to the first; the arrow keys walk the cards,
 * and Delete closes the window of one. The overview stays open while windows
 * are closed.
 */
@Component({
  selector: 'rl-window-overview',
  imports: [ReliefDialog, ReliefTextField, ReliefText, ReliefWindowCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './window-overview.html',
  styleUrl: './window-overview.css',
})
export class ReliefWindowOverview {
  readonly open = model(false);
  readonly windows = input<readonly OverviewWindow[]>([]);
  readonly title = input('All Windows');
  /** Go to this window; the overview has closed. */
  readonly chosen = output<OverviewWindow>();
  /** Close this window. It stays in the overview until it leaves `windows`. */
  readonly closed = output<OverviewWindow>();

  protected readonly _query = signal('');
  protected readonly _found = computed(() => foundWindows(this.windows(), this._query()));
  protected readonly _nothing = computed(() =>
    this.windows().length ? 'No window by that name.' : 'No windows are open.',
  );

  private readonly field = viewChild.required(ReliefTextField);
  private readonly cards = viewChildren(ReliefWindowCard);
  private readonly items = viewChildren<unknown, ElementRef<HTMLElement>>(ReliefWindowCard, {
    read: ElementRef,
  });

  /** Where focus was on a card, to stay there when its window goes. */
  #at = -1;

  readonly #startOver = effect(() => {
    if (this.open()) this._query.set('');
  });

  readonly #keepsFocus = afterRenderEffect(() => {
    const cards = this.cards();
    if (this.#at < 0 || !this.open() || this.#focused() >= 0) return;
    const next = afterClosing(this.#at, cards.length);
    if (next < 0) this._focusField();
    else cards[next].focus();
  });

  protected _focusField(): void {
    this.field().focus();
  }

  protected _leaveCards(): void {
    this.#at = -1;
  }

  protected _go(window: OverviewWindow | undefined): void {
    if (!window) return;
    this.open.set(false);
    this.chosen.emit(window);
  }

  protected _onFieldDown(event: Event): void {
    event.preventDefault();
    this.cards()[0]?.focus();
  }

  protected _onFocus(): void {
    this.#at = this.#focused();
  }

  protected _onGridKey(event: KeyboardEvent): void {
    const at = this.#focused();
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.closed.emit(this._found()[at]);
      return;
    }
    const move = gridMoveFor(event.key);
    if (!move) return;
    event.preventDefault();
    const columns = columnsOf(this.items().map(({ nativeElement }) => nativeElement.offsetTop));
    const next = gridIndex(move, at, this.cards().length, columns);
    if (next < 0) this._focusField();
    else this.cards()[next].focus();
  }

  #focused(): number {
    return this.items().findIndex(({ nativeElement }) =>
      nativeElement.contains(document.activeElement),
    );
  }
}
