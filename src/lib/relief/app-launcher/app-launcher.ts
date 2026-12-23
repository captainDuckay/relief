import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { ReliefDesktopIcon } from '../desktop-icon/desktop-icon';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefText } from '../text/text';
import { ReliefTextField } from '../text-field/text-field';
import { columnsOf, foundApps, gridIndex, gridMoveFor } from './functions';
import { LauncherApp } from './models';

/**
 * Every program on the machine, over the whole screen. Typing narrows the
 * list and Enter starts the first one found; the arrow keys walk the grid.
 * Programs that bring a `picture` keep their own icons.
 */
@Component({
  selector: 'rl-app-launcher',
  imports: [ReliefDialog, ReliefTextField, ReliefDesktopIcon, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-launcher.html',
  styleUrl: './app-launcher.css',
})
export class ReliefAppLauncher {
  readonly open = model(false);
  readonly apps = input<readonly LauncherApp[]>([]);
  readonly title = input('Applications');
  /** An app was chosen; the launcher has closed. */
  readonly launched = output<LauncherApp>();

  protected readonly _query = signal('');
  protected readonly _found = computed(() => foundApps(this.apps(), this._query()));

  private readonly field = viewChild.required(ReliefTextField);
  private readonly items = viewChildren<unknown, ElementRef<HTMLElement>>(ReliefDesktopIcon, {
    read: ElementRef,
  });

  readonly #startOver = effect(() => {
    if (this.open()) this._query.set('');
  });

  protected _focusField(): void {
    this.field().focus();
  }

  protected _launch(app: LauncherApp | undefined): void {
    if (!app) return;
    this.open.set(false);
    this.launched.emit(app);
  }

  protected _onFieldDown(event: Event): void {
    event.preventDefault();
    this.#elements()[0]?.focus();
  }

  protected _onGridKey(event: KeyboardEvent): void {
    const move = gridMoveFor(event.key);
    if (!move) return;
    event.preventDefault();
    const elements = this.#elements();
    const columns = columnsOf(elements.map((element) => element.offsetTop));
    const at = elements.indexOf(document.activeElement as HTMLElement);
    const next = gridIndex(move, at, elements.length, columns);
    if (next < 0) this._focusField();
    else elements[next].focus();
  }

  #elements(): HTMLElement[] {
    return this.items().map((item) => item.nativeElement);
  }
}
