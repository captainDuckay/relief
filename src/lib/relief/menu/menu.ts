import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { IconName } from '../core/icons';
import { ReliefInteraction } from '../core/interaction';
import { ReliefTiles } from '../tiles/tiles';
import { MENU_DISMISSAL_REFOCUSES } from './constants';
import { drawMenuTrigger, moveMenuIndex } from './functions';
import { ReliefMenuPanel } from './menu-panel/menu-panel';
import { MenuItem } from './models';
import { MenuDismissal, MenuMove, MenuVariant } from './types';

const TRIGGER_KEY_MOVES = new Map<string, MenuMove>([
  ['ArrowDown', 'first'],
  ['Enter', 'first'],
  [' ', 'first'],
  ['ArrowUp', 'last'],
]);

/**
 * A pull-down menu. As `bar` it is a title in a menu bar; as `button` it is a
 * framed button with a chevron. The open item is inverted, the way a
 * highlight has always looked in one bit.
 */
@Component({
  selector: 'rl-menu',
  imports: [ReliefTiles, ReliefInteraction, ReliefMenuPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.open]': '_open()',
    '(document:pointerdown)': '_onDocumentPointerDown($event)',
  },
  templateUrl: './menu.html',
  styleUrl: './menu.css',
})
export class ReliefMenu {
  readonly label = input.required<string>();
  readonly icon = input<IconName | null>(null);
  readonly items = input<readonly MenuItem[]>([]);
  readonly variant = input<MenuVariant>('button');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly selected = output<MenuItem>();

  protected readonly _open = signal(false);
  protected readonly _triggerState = viewChild.required<ReliefInteraction>('triggerState');
  protected readonly _trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  protected readonly _panel = viewChild(ReliefMenuPanel);

  protected readonly _triggerBitmap = computed(() => {
    const state = this._triggerState();
    return drawMenuTrigger({
      label: this.label(),
      icon: this.icon(),
      variant: this.variant(),
      open: this._open(),
      pressed: state.pressed(),
      focusVisible: state.focusVisible(),
      disabled: this.disabled(),
    });
  });

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected _toggle(): void {
    if (this._open()) this.#close(false);
    else this.#show(-1);
  }

  protected _onTriggerKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const move = TRIGGER_KEY_MOVES.get(event.key);
    if (!move) return;
    event.preventDefault();
    this.#show(moveMenuIndex(this.items(), -1, move));
  }

  protected _onChosen(item: MenuItem): void {
    this.selected.emit(item);
    this.#close(true);
  }

  protected _onDismissed(dismissal: MenuDismissal): void {
    this.#close(MENU_DISMISSAL_REFOCUSES[dismissal]);
  }

  protected _onDocumentPointerDown(event: PointerEvent): void {
    if (this._open() && !this.#host.contains(event.target as Node)) this.#close(false);
  }

  #show(focusIndex: number): void {
    this._open.set(true);
    if (focusIndex >= 0) requestAnimationFrame(() => this._panel()?.focusItem(focusIndex));
  }

  #close(refocus: boolean): void {
    this._open.set(false);
    if (refocus) this._trigger().nativeElement.focus({ preventScroll: true });
  }
}
