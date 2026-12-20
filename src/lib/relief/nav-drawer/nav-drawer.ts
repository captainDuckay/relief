import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
  viewChildren,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { drawerFocusIndex } from './functions';
import { DrawerDestination } from './models';
import { ReliefNavDrawerHeading } from './nav-drawer-heading/nav-drawer-heading';
import { ReliefNavDrawerRow } from './nav-drawer-row/nav-drawer-row';

const MIN_WIDTH = 96;

/**
 * A navigation drawer: every destination as a full row, grouped under small
 * headings. The current row is a solid pill; the row under the pointer gets
 * an outline. Standard, it stands beside the content; inside an
 * `dialog[rl-sheet] side="start"` it is the modal drawer of a narrow screen.
 */
@Component({
  selector: 'nav[rl-nav-drawer]',
  imports: [ReliefNavDrawerHeading, ReliefNavDrawerRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'label()',
    '(keydown)': '_onKeydown($event)',
  },
  templateUrl: './nav-drawer.html',
  styleUrl: './nav-drawer.css',
})
export class ReliefNavDrawer {
  readonly destinations = input<readonly DrawerDestination[]>([]);
  readonly selected = model('');
  readonly label = input('Main');

  protected readonly _rowButtons = viewChildren(ReliefNavDrawerRow, { read: ElementRef });

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );

  protected readonly _width = computed(() => Math.max(MIN_WIDTH, this.#space()[0]));

  protected _onKeydown(event: KeyboardEvent): void {
    const buttons: HTMLButtonElement[] = this._rowButtons().map((ref) => ref.nativeElement);
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = drawerFocusIndex(event.key, at, buttons.length);
    if (next === null) return;
    event.preventDefault();
    buttons[next].focus();
  }
}
