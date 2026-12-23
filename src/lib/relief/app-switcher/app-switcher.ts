import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { wrappedIndex } from '../core/functions';
import { ReliefProgramPicture } from '../program-picture/program-picture';
import { ReliefTiles } from '../tiles/tiles';
import { drawSwitcher, isCycleKey, switcherPictures } from './functions';
import { SwitcherApp } from './models';

const ELEVATION = 2.4;
const REVEAL_MS = 160;
const MIN_APPS_TO_SWITCH = 2;

/**
 * The app switcher. Hold Alt and press Tab (or `, where the system keeps
 * Alt+Tab for itself) to show the running apps; press again to move along,
 * with Shift to go back. Letting go of Alt switches to the chosen one;
 * Escape changes nothing. Apps are listed most recent first.
 */
@Component({
  selector: 'rl-app-switcher',
  imports: [ReliefTiles, ReliefProgramPicture],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-switcher.html',
  styleUrl: './app-switcher.css',
})
export class ReliefAppSwitcher {
  readonly apps = input<readonly SwitcherApp[]>([]);
  readonly chosen = output<SwitcherApp>();

  protected readonly _elevation = ELEVATION;
  protected readonly _revealMs = REVEAL_MS;
  protected readonly _open = signal(false);
  readonly #index = signal(0);
  protected readonly _chosen = computed(() => this.apps()[this.#index()]);
  protected readonly _bitmap = computed(() => drawSwitcher(this.apps(), this.#index()));

  protected readonly _pictures = computed(() => switcherPictures(this.apps()));

  readonly #onKeyDown = (event: KeyboardEvent): void => {
    if (isCycleKey(event)) {
      this.#cycle(event);
    } else if (this._open() && event.key === 'Escape') {
      event.preventDefault();
      this._open.set(false);
    }
  };

  readonly #onKeyUp = (event: KeyboardEvent): void => {
    if (!this._open() || event.key !== 'Alt') return;
    this._open.set(false);
    const app = this._chosen();
    if (app) this.chosen.emit(app);
  };

  readonly #listening = (() => {
    document.addEventListener('keydown', this.#onKeyDown, true);
    document.addEventListener('keyup', this.#onKeyUp, true);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('keydown', this.#onKeyDown, true);
      document.removeEventListener('keyup', this.#onKeyUp, true);
    });
    return true;
  })();

  #cycle(event: KeyboardEvent): void {
    const count = this.apps().length;
    if (count < MIN_APPS_TO_SWITCH) return;
    event.preventDefault();
    const step = event.shiftKey ? -1 : 1;
    if (this._open()) {
      this.#index.update((index) => wrappedIndex(index, step, count));
    } else {
      this._open.set(true);
      this.#index.set(wrappedIndex(0, step, count));
    }
  }
}
