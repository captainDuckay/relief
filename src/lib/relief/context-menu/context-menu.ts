import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { tileGeometry } from '../core/functions';
import { readPitch } from '../core/painter';
import { MENU_DISMISSAL_REFOCUSES } from '../menu/constants';
import { menuLayout, moveMenuIndex } from '../menu/functions';
import { ReliefMenuPanel } from '../menu/menu-panel/menu-panel';
import { MenuItem } from '../menu/models';
import { MenuDismissal } from '../menu/types';
import { isContextMenuKey, placeMenu } from './functions';
import { ViewportPoint } from './models';

const KEYBOARD_ANCHOR_INSET_PX = 8;

/**
 * A menu that opens where you right-click, or from the keyboard with
 * Shift+F10 or the Menu key. Place it inside the element it belongs to;
 * it listens on its parent. Where menus are nested, only the innermost
 * one opens. It keeps itself inside the window.
 */
@Component({
  selector: 'rl-context-menu',
  imports: [ReliefMenuPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:pointerdown)': '_onDocumentPointerDown($event)' },
  templateUrl: './context-menu.html',
  styleUrl: './context-menu.css',
})
export class ReliefContextMenu {
  readonly items = input<readonly MenuItem[]>([]);
  readonly label = input('Context menu');
  readonly selected = output<MenuItem>();

  protected readonly _at = signal<ViewportPoint | null>(null);
  protected readonly _panel = viewChild(ReliefMenuPanel);

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #env = inject(ReliefEnvironment);
  readonly #destroyRef = inject(DestroyRef);
  #returnFocus: HTMLElement | null = null;

  readonly #listenOnParent = afterNextRender(() => {
    const target = this.#host.parentElement;
    if (!target) return;
    const onContextMenu = (event: MouseEvent) => {
      if (event.defaultPrevented) return this.#close(false);
      event.preventDefault();
      this.#openAt({ x: event.clientX, y: event.clientY }, false);
    };
    const onKeydown = (event: KeyboardEvent) => {
      if (!isContextMenuKey(event)) return;
      if (event.defaultPrevented) return this.#close(false);
      event.preventDefault();
      const box = (event.target as HTMLElement).getBoundingClientRect();
      this.#openAt({ x: box.left + KEYBOARD_ANCHOR_INSET_PX, y: box.bottom }, true);
    };
    target.addEventListener('contextmenu', onContextMenu);
    target.addEventListener('keydown', onKeydown);
    this.#destroyRef.onDestroy(() => {
      target.removeEventListener('contextmenu', onContextMenu);
      target.removeEventListener('keydown', onKeydown);
    });
  });

  protected _onChosen(item: MenuItem): void {
    this.selected.emit(item);
    this.#close(true);
  }

  protected _onDismissed(dismissal: MenuDismissal): void {
    this.#close(MENU_DISMISSAL_REFOCUSES[dismissal]);
  }

  protected _onDocumentPointerDown(event: PointerEvent): void {
    if (this._at() && !this.#host.contains(event.target as Node)) this.#close(false);
  }

  #openAt(anchor: ViewportPoint, focusFirstItem: boolean): void {
    this.#returnFocus = document.activeElement as HTMLElement | null;
    const tileSize = tileGeometry(
      readPitch(this.#host.parentElement ?? this.#host),
      this.#env.devicePixelRatio(),
    ).cssTile;
    const viewport = { width: innerWidth, height: innerHeight };
    this._at.set(placeMenu(anchor, menuLayout(this.items()), tileSize, viewport));
    requestAnimationFrame(() => {
      const panel = this._panel();
      if (focusFirstItem) panel?.focusItem(moveMenuIndex(this.items(), -1, 'first'));
      else panel?.focus();
    });
  }

  #close(refocus: boolean): void {
    this._at.set(null);
    if (refocus) this.#returnFocus?.focus({ preventScroll: true });
  }
}
