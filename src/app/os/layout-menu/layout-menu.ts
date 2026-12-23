import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { ReliefMenu } from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { InputDevices } from '../machine/machine';
import { layoutMenu, nextLayout } from './functions';

/** Which keyboard layout is on, in the menu bar, when there is more than one to choose from. */
@Component({
  selector: 'app-layout-menu',
  imports: [ReliefMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './layout-menu.html',
  styleUrl: './layout-menu.css',
})
export class LayoutMenu {
  protected readonly _devices = inject(InputDevices);

  readonly #several = computed(() => this._devices.layouts().length > 1);
  protected readonly _shown = computed(() =>
    this.#several()
      ? this._devices.layouts().find(({ id }) => id === this._devices.layout())
      : undefined,
  );
  protected readonly _items = computed(() =>
    layoutMenu(this._devices.layouts(), this._devices.layout()),
  );

  readonly #command = inject(DestroyRef).onDestroy(
    inject(DesktopCommands).provide('next-layout', {
      enabled: this.#several,
      run: () =>
        this._devices.layout.update((current) => nextLayout(this._devices.layouts(), current)),
    }),
  );
}
