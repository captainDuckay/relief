import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { IconName } from '../../core/icons';
import { ReliefText } from '../../text/text';
import { PREFERENCES } from '../constants';

/**
 * One pane of `rl-preferences`: its heading and whatever settings are put
 * inside. Only the chosen pane is shown.
 */
@Component({
  selector: 'section[rl-preferences-pane]',
  imports: [ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'tabpanel',
    tabindex: '0',
    '[id]': 'panelId()',
    '[attr.aria-labelledby]': 'tabId()',
    '[hidden]': '!_shown()',
  },
  templateUrl: './preferences-pane.html',
  styleUrl: './preferences-pane.css',
})
export class ReliefPreferencesPane {
  /** The pane's id, given as the attribute's value: `<section rl-preferences-pane="network">`. */
  readonly paneId = input.required<string>({ alias: 'rl-preferences-pane' });
  readonly label = input.required<string>();
  readonly icon = input<IconName | null>(null);
  /** More words the sidebar search finds this pane by. */
  readonly keywords = input<readonly string[]>([]);

  readonly #preferences = inject(PREFERENCES);
  protected readonly _shown = computed(() => this.#preferences.current() === this.paneId());
  /** The id of the pane's element, for the sidebar tab that controls it. */
  readonly panelId = computed(() => `${this.#preferences.id}-panel-${this.paneId()}`);
  /** The id of the sidebar tab that names it. */
  readonly tabId = computed(() => `${this.#preferences.id}-tab-${this.paneId()}`);
}
