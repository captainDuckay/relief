import { Directive, inject, input } from '@angular/core';
import { ReliefShortcuts } from './shortcuts';

/**
 * Makes its host's scope the active one whenever focus or a press lands
 * inside it, so an app's shortcuts follow its window to the front.
 */
@Directive({
  selector: '[rlShortcutScope]',
  host: {
    '(focusin)': '_activate()',
    '(pointerdown)': '_activate()',
  },
})
export class ReliefShortcutScope {
  /** The scope its shortcuts are registered under. */
  readonly rlShortcutScope = input.required<string>();

  readonly #shortcuts = inject(ReliefShortcuts);

  protected _activate(): void {
    this.#shortcuts.activeScope.set(this.rlShortcutScope());
  }
}
