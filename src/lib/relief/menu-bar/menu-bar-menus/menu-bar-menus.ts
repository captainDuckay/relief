import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { ReliefEnvironment } from '../../core/environment';
import { IconName } from '../../core/icons';
import { ICON_SIZE } from '../../core/constants';
import { measureInTiles } from '../../core/measure';
import { ReliefIcon } from '../../icon/icon';
import { ReliefMenu } from '../../menu/menu';
import { MenuItem } from '../../menu/models';
import { MORE_MENU_LABEL } from '../constants';
import { barMenuWidth, fitMenus, foldMenus } from '../functions';
import { MenuBarMenu, MenuBarSelection } from '../models';

/** Tiles between the system mark and the first menu. */
const MARK_GAP = 4;
/** Tiles between neighbouring menu titles. */
const MENU_GAP = 1;

/**
 * The menus of the bar, after the system mark. It measures the room it is
 * given; the menus that do not fit are folded, from the right, into one
 * More menu, under their own names.
 */
@Component({
  selector: 'nav[rl-menu-bar-menus]',
  imports: [ReliefMenu, ReliefIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--rl-mark-gap]': '_markGap', '[style.--rl-menu-gap]': '_menuGap' },
  templateUrl: './menu-bar-menus.html',
  styleUrl: './menu-bar-menus.css',
})
export class ReliefMenuBarMenus {
  readonly menus = input<readonly MenuBarMenu[]>([]);
  readonly mark = input<IconName>('sparkle');
  readonly markLabel = input('Relief');
  readonly selected = output<MenuBarSelection>();

  protected readonly _markGap = MARK_GAP;
  protected readonly _menuGap = MENU_GAP;
  protected readonly _moreLabel = MORE_MENU_LABEL;

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );

  readonly #fitting = computed(() => {
    const menus = this.menus();
    const width = this.#space()[0];
    const available = width ? width - ICON_SIZE - MARK_GAP : 0;
    return fitMenus(
      menus.map((m) => barMenuWidth(m.label)),
      available,
      barMenuWidth(MORE_MENU_LABEL),
      MENU_GAP,
    );
  });
  protected readonly _shown = computed(() => this.menus().slice(0, this.#fitting()));
  protected readonly _overflow = computed(() => foldMenus(this.menus().slice(this.#fitting())));

  protected _onMore(item: MenuItem): void {
    const menu = this._overflow().owners.get(item);
    if (menu) this.selected.emit({ menu, item });
  }
}
