import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  viewChild,
} from '@angular/core';
import { ReliefCard } from '../card/card';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefScrollArea } from '../scroll-area/scroll-area';
import { ReliefText } from '../text/text';

const CENTRED_REVEAL = { direction: 'scatter', durationMs: 520 } as const;
const FULLSCREEN_REVEAL = { direction: 'down', durationMs: 420 } as const;

/**
 * A modal dialog that is the native `<dialog>` element, so focus is trapped
 * and Escape closes it for free. The plane behind is dimmed with a dither,
 * and the frame assembles itself tile by tile; the content appears once it
 * has, and `arrived` says when it can take focus. It is never larger than
 * the screen: the title and actions stay, and what is between them scrolls.
 *
 * As `fullscreen` it takes the whole screen, the way a phone shows a task
 * that needs room: a close box and the actions along the top, the title
 * on its own row beneath them, like a large top app bar.
 */
@Component({
  selector: 'dialog[rl-dialog]',
  imports: [ReliefCard, ReliefText, ReliefIconButton, ReliefScrollArea],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'rl-dialog',
    '[class.full]': 'fullscreen()',
    '[attr.aria-label]': 'title()',
    '(cancel)': '_onCancel($event)',
    '(close)': '_onClose()',
    '(click)': '_onBackdropClick($event)',
  },
  templateUrl: './dialog.html',
  styleUrl: './dialog.css',
})
export class ReliefDialog {
  readonly open = model(false);
  readonly title = input('');
  /** Width in tiles. */
  readonly widthInTiles = input(200, { alias: 'width', transform: numberAttribute });
  /** Close when the dimmed plane around the dialog is clicked. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** Take the whole screen, with the actions in a row along the top. */
  readonly fullscreen = input(false, { transform: booleanAttribute });
  /** The content has appeared after opening, and can take focus. */
  readonly arrived = output<void>();

  protected readonly _card = viewChild.required(ReliefCard);
  protected readonly _content = viewChild.required<ElementRef<HTMLElement>>('content');

  readonly #dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  readonly #injector = inject(Injector);

  protected readonly _width = computed(() =>
    this.fullscreen() ? null : `calc(var(--rl-u) * ${this.widthInTiles()})`,
  );
  protected readonly _reveal = computed(() =>
    this.fullscreen() ? FULLSCREEN_REVEAL : CENTRED_REVEAL,
  );

  readonly #syncOpen = effect(() => {
    const dialog = this.#dialog;
    if (this.open() && !dialog.open) {
      dialog.showModal();
      this._card().replay();
      afterNextRender(() => this.#announceArrival(), { injector: this.#injector });
    } else if (!this.open() && dialog.open) {
      dialog.close();
    }
  });

  async #announceArrival(): Promise<void> {
    const arriving = this._content().nativeElement.getAnimations();
    await Promise.allSettled(arriving.map((animation) => animation.finished));
    if (this.open() && this.#dialog.open) this.arrived.emit();
  }

  /** The browser says so a little later, when the dialog can be open again already. */
  protected _onClose(): void {
    if (!this.#dialog.open) this.open.set(false);
  }

  protected _onCancel(event: Event): void {
    event.preventDefault();
    this.open.set(false);
  }

  protected _onBackdropClick(event: MouseEvent): void {
    if (this.dismissible() && event.target === this.#dialog) this.open.set(false);
  }
}
