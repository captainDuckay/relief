import { Injectable, computed, inject, signal } from '@angular/core';
import { PROGRAM_PICTURES } from '../../../../stories/program-pictures';
import { Tray } from '../machine';
import { TrayItem } from '../models';
import { DemoPrograms } from './demo-programs';

/**
 * Music puts its icon in the menu bar, and keeps it there when its window is
 * gone. Web has one as long as others see the screen.
 */
@Injectable()
export class DemoTray extends Tray {
  readonly #programs = inject(DemoPrograms);
  readonly #shuffled = signal(true);
  readonly #there = signal(true);

  readonly #sharing = computed<readonly TrayItem[]>(() => {
    const sharing = this.#programs.sharing();
    if (!sharing) return [];
    return [
      {
        id: 'sharing',
        label: `Web is sharing ${sharing.what}`,
        picture: PROGRAM_PICTURES.browser,
        attention: true,
        activates: true,
        menu: [
          { value: 'open', label: 'Show Web' },
          { value: 'stop', label: 'Stop Sharing' },
        ],
      },
    ];
  });
  readonly #music = computed<readonly TrayItem[]>(() =>
    this.#there()
      ? [
          {
            id: 'music',
            label: 'Music',
            picture: PROGRAM_PICTURES.music,
            menu: [
              { value: 'open', label: 'Open Music' },
              { value: 'shuffle', label: 'Shuffle', checked: this.#shuffled() },
              { divider: true },
              { value: 'quit', label: 'Quit' },
            ],
          },
        ]
      : [],
  );

  readonly items = computed(() => [...this.#sharing(), ...this.#music()]);

  activate(item: string): void {
    this.choose(item, 'open');
  }

  choose(item: string, value: string): void {
    if (item === 'sharing') this.#chooseSharing(value);
    else if (value === 'open') this.#programs.launch('music');
    else if (value === 'shuffle') this.#shuffled.update((shuffled) => !shuffled);
    else this.#there.set(false);
  }

  #chooseSharing(value: string): void {
    const sharing = this.#programs.sharing();
    if (value === 'stop') this.#programs.sharing.set(null);
    else if (sharing) this.#programs.ask(sharing.window, 'front');
  }
}
