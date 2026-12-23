import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefIconButton, ReliefScreenKeyboard } from '../../../lib/relief';
import { Assistance, InputDevices } from '../machine/machine';
import { DesktopSession } from '../session/desktop-session';
import { isInTheWay } from './functions';

/** What the person types in. */
const FIELDS = 'input, textarea, [contenteditable], [data-surface]';

/**
 * The keyboard on the screen, over everything, the lock screen too. An open
 * dialog makes all outside it deaf, so the keyboard moves into the dialog
 * that has the focus. It goes to the top when it would cover what is typed in.
 * The lock screen has a button for it, for who has no other keyboard.
 */
@Component({
  selector: 'app-screen-keyboard',
  imports: [ReliefScreenKeyboard, ReliefIconButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:focusin)': '_follow($event.target)',
    '(document:focusout)': '_putAtTop(false)',
  },
  templateUrl: './screen-keyboard.html',
  styleUrl: './screen-keyboard.css',
})
export class ScreenKeyboard {
  protected readonly _assistance = inject(Assistance);
  protected readonly _devices = inject(InputDevices);
  protected readonly _session = inject(DesktopSession);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly keys = viewChild.required<ElementRef<HTMLElement>>('keys');

  protected readonly _atTop = signal(false);

  readonly #showing = afterRenderEffect(() => {
    if (!this._assistance.screenKeyboard()) return this.#place(null);
    this._session.locked();
    this.#place(document.activeElement);
  });

  /** A dialog that closes takes what is in it along. */
  readonly #leavesClosedDialogs = (() => {
    const leave = () => this.#place(document.activeElement);
    document.addEventListener('close', leave, true);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('close', leave, true);
      this.keys().nativeElement.remove();
    });
    return true;
  })();

  protected _follow(target: EventTarget | null): void {
    this.#place(target as Element | null);
  }

  /** Afterwards: what has the focus can go while the page is being drawn. */
  protected _putAtTop(top: boolean): void {
    queueMicrotask(() => this._atTop.set(top));
  }

  /** In the top layer, where only a popover can be over an open dialog. */
  #place(focused: Element | null): void {
    const keys = this.keys().nativeElement;
    if (!this._assistance.screenKeyboard()) {
      if (keys.matches(':popover-open')) keys.hidePopover();
      return;
    }
    if (keys.contains(focused)) return;
    const home = focused?.closest('dialog[open]') ?? this.#host;
    if (keys.parentElement !== home) home.append(keys);
    if (!keys.matches(':popover-open')) keys.showPopover();
    const field = focused?.matches(FIELDS) ? focused.getBoundingClientRect() : null;
    this._putAtTop(!!field && isInTheWay(field, innerHeight, keys.offsetHeight));
  }
}
