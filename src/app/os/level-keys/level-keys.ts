import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LevelReading, ReliefLevelDisplay } from '../../../lib/relief';
import { Displays, Players, Sound } from '../machine/machine';
import { changedLevel, levelChange, mediaKey } from './functions';

/** The volume and brightness keys, with the level they show for a moment, and the keys for music. */
@Component({
  selector: 'app-level-keys',
  imports: [ReliefLevelDisplay],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': '_onKey($event)' },
  template: `<rl-level-display [reading]="_reading()" />`,
})
export class LevelKeys {
  readonly #sound = inject(Sound);
  readonly #displays = inject(Displays);
  readonly #players = inject(Players);

  protected readonly _reading = signal<LevelReading | null>(null);

  protected _onKey(event: KeyboardEvent): void {
    if (event.key === 'AudioVolumeMute') {
      event.preventDefault();
      this.#sound.muted.update((muted) => !muted);
      return this.#showVolume();
    }
    const media = mediaKey(event.key);
    if (media) {
      event.preventDefault();
      return this.#players[media]();
    }
    const change = levelChange(event.key);
    if (!change) return;
    event.preventDefault();
    if (change.kind === 'brightness') {
      this.#displays.brightness.update((value) => changedLevel(value, change.by));
      this._reading.set({ icon: 'sun', label: 'Brightness', value: this.#displays.brightness() });
      return;
    }
    this.#sound.muted.set(false);
    this.#sound.volume.update((value) => changedLevel(value, change.by));
    this.#showVolume();
  }

  #showVolume(): void {
    this._reading.set(
      this.#sound.muted()
        ? { icon: 'mute', label: 'Volume', value: 0 }
        : { icon: 'volume', label: 'Volume', value: this.#sound.volume() },
    );
  }
}
