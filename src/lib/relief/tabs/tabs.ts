import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  signal,
  viewChildren,
} from '@angular/core';
import { ReliefDivider } from '../divider/divider';
import { ReliefTiles } from '../tiles/tiles';
import { drawHoverTrack, tabBars, tabIndexForKey } from './functions';
import { TabBar, TabItem } from './models';
import { ReliefTab } from './tab/tab';

let nextId = 0;

/**
 * Primary tabs. The active tab carries a three-pixel bar that sits on the
 * shared baseline, and a dotted line slides out from it to the tab under the
 * pointer. Arrow keys move between tabs and select them.
 */
@Component({
  selector: 'rl-tabs',
  imports: [ReliefTab, ReliefTiles, ReliefDivider],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'tablist',
    '[attr.aria-label]': 'label() || null',
    '(keydown)': '_onKeydown($event)',
  },
  templateUrl: './tabs.html',
  styleUrl: './tabs.css',
})
export class ReliefTabs {
  readonly tabs = input<readonly TabItem[]>([]);
  readonly selected = model('');
  readonly label = input('');
  /** When set, each tab points at the element with id `panelPrefix + tab.id`. */
  readonly panelPrefix = input('');

  protected readonly _tabButtons = viewChildren(ReliefTab);

  protected readonly _hovered = signal<string | null>(null);

  readonly #bars = computed(() => tabBars(this.tabs()));
  readonly #activeBar = computed(() => this.#barOf(this.selected()));

  protected readonly _hoverTrack = computed(() => drawHoverTrack(this.#bars(), this.#activeBar()));
  protected readonly _hoverLine = computed(() => this.#barOf(this._hovered()) ?? this.#activeBar());

  readonly #id = `rl-tabs-${nextId++}`;

  #barOf(tabId: string | null): TabBar | undefined {
    return this.#bars()[this.tabs().findIndex((tab) => tab.id === tabId)];
  }

  protected _tabId(tabId: string): string {
    return `${this.#id}-${tabId}`;
  }

  protected _panelId(tabId: string): string | null {
    return this.panelPrefix() ? this.panelPrefix() + tabId : null;
  }

  protected _onKeydown(event: KeyboardEvent): void {
    const tabs = this.tabs();
    const at = tabs.findIndex((tab) => tab.id === this.selected());
    const next = tabIndexForKey(event.key, at, tabs.length);
    if (next === null) return;
    event.preventDefault();
    this.selected.set(tabs[next].id);
    this._tabButtons()[next]?.focusFromKeyboard();
  }
}
