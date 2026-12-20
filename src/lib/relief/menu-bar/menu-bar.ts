import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { IconName } from '../core/icons';
import { ReliefDivider } from '../divider/divider';
import { ReliefText } from '../text/text';
import { ReliefMenuBarMenus } from './menu-bar-menus/menu-bar-menus';
import { MenuBarMenu, MenuBarSelection } from './models';

const clockTickMs = 15_000;

/**
 * The bar across the top of the screen: the system mark, the menus of the
 * app in front, and on the right whatever status items are put in the
 * `[rl-menu-bar-status]` slot, then the clock. When the bar is too narrow
 * for every menu, the ones that do not fit fold into a More menu.
 */
@Component({
  selector: 'rl-menu-bar',
  imports: [ReliefMenuBarMenus, ReliefText, ReliefDivider],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './menu-bar.html',
  styleUrl: './menu-bar.css',
})
export class ReliefMenuBar {
  readonly menus = input<readonly MenuBarMenu[]>([]);
  readonly label = input('Menu bar');
  readonly mark = input<IconName>('sparkle');
  readonly markLabel = input('Relief');
  readonly clock = input(true, { transform: booleanAttribute });
  readonly selected = output<MenuBarSelection>();

  readonly #now = signal(new Date());
  protected readonly _time = computed(() =>
    this.#now().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );

  readonly #ticking = (() => {
    const timer = setInterval(() => this.#now.set(new Date()), clockTickMs);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    return timer;
  })();
}
