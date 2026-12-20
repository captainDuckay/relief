import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  model,
  signal,
} from '@angular/core';
import { MenuItem, ReliefIcon, ReliefMenu, ReliefText } from '../../../lib/relief';
import { CLOCK_TICK_MS, EDIT_MENU, FILE_MENU, TILT_ITEM_VALUE } from './constants';
import { clockText, viewMenu } from './functions';

@Component({
  selector: 'header[app-menubar]',
  imports: [ReliefIcon, ReliefMenu, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './menubar.html',
  styleUrl: './menubar.css',
})
export class Menubar {
  readonly pitch = model.required<number>();
  readonly tilt = model.required<boolean>();

  protected readonly _fileMenu = FILE_MENU;
  protected readonly _editMenu = EDIT_MENU;
  protected readonly _viewMenu = computed(() => viewMenu(this.pitch(), this.tilt()));
  protected readonly _clock = signal(clockText(new Date()));

  readonly #ticker = setInterval(() => this._clock.set(clockText(new Date())), CLOCK_TICK_MS);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.#ticker));
  }

  protected _onView(item: MenuItem): void {
    if (item.value === TILT_ITEM_VALUE) this.tilt.update((tilt) => !tilt);
    else if (item.value) this.pitch.set(Number(item.value));
  }
}
