import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { ReliefButton } from '../button/button';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefShortcuts } from '../shortcuts/shortcuts';
import { ReliefText } from '../text/text';
import { ReliefShortcutGroup } from './shortcut-group/shortcut-group';

const helpGroup = 'Help';

/**
 * Lists the keyboard shortcuts that work right now, under their headings,
 * with each combination drawn as keycaps. Press ? (or ⌘/ and Ctrl+/, which
 * also work while typing) to open or close it; Escape closes it too.
 */
@Component({
  selector: 'rl-shortcut-help',
  imports: [ReliefDialog, ReliefButton, ReliefText, ReliefShortcutGroup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': '_onEscape($event)' },
  templateUrl: './shortcut-help.html',
  styleUrl: './shortcut-help.css',
})
export class ReliefShortcutHelp {
  readonly open = model(false);
  readonly title = input('Keyboard shortcuts');
  /** Width in tiles. */
  readonly width = input(300, { transform: numberAttribute });

  readonly #shortcuts = inject(ReliefShortcuts);
  protected readonly _groups = this.#shortcuts.groups;

  readonly #registered = inject(DestroyRef).onDestroy(
    this.#shortcuts.register(
      {
        id: 'rl-shortcut-help',
        keys: '?',
        label: 'Show shortcuts',
        group: helpGroup,
        run: () => this._toggle(),
      },
      {
        id: 'rl-shortcut-help-anywhere',
        keys: 'mod+/',
        label: 'Show while typing',
        group: helpGroup,
        allowInInputs: true,
        run: () => this._toggle(),
      },
    ),
  );

  protected _onEscape(event: Event): void {
    if (!this.open()) return;
    event.preventDefault();
    this.open.set(false);
  }

  protected _toggle(): void {
    this.open.update((open) => !open);
  }
}
