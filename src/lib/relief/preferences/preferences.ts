import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  input,
  model,
  numberAttribute,
  signal,
  viewChildren,
} from '@angular/core';
import { ReliefListItem } from '../list/list-item';
import { ReliefScrollArea } from '../scroll-area/scroll-area';
import { ReliefText } from '../text/text';
import { ReliefTextField } from '../text-field/text-field';
import { PREFERENCES } from './constants';
import { matchesSearch, stepIndex } from './functions';
import { PreferencesContext } from './models';
import { ReliefPreferencesPane } from './preferences-pane/preferences-pane';

let nextId = 0;

/**
 * A settings window's body: a sidebar of panes on the left, the chosen
 * pane on the right. Put each pane inside as a
 * `<section rl-preferences-pane="id" label="…">`. The sidebar is a
 * vertical tab list: the arrow keys, Home and End move and show a pane at
 * once. Its search field narrows the list; Enter there opens the first match.
 * Given less height than it needs, the sidebar and the pane each scroll.
 */
@Component({
  selector: 'rl-preferences',
  imports: [ReliefListItem, ReliefText, ReliefTextField, ReliefScrollArea],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: PREFERENCES, useExisting: forwardRef(() => ReliefPreferences) }],
  host: { '[style.--rl-preferences-sidebar]': 'sidebarWidth()' },
  templateUrl: './preferences.html',
  styleUrl: './preferences.css',
})
export class ReliefPreferences implements PreferencesContext {
  /** What the sidebar is called, for screen readers. */
  readonly label = input('Settings');
  /** The id of the pane shown; the first pane when empty. */
  readonly pane = model('');
  /** Shows a search field above the sidebar. */
  readonly searchable = input(true, { transform: booleanAttribute });
  /** Sidebar width in tiles. */
  readonly sidebarWidth = input(120, { transform: numberAttribute });

  readonly id = `rl-preferences-${nextId++}`;
  private readonly panes = contentChildren(ReliefPreferencesPane);
  private readonly tabs = viewChildren(ReliefListItem, { read: ElementRef });

  /** The id of the pane shown. */
  readonly current = computed(() => this.pane() || this.panes()[0]?.paneId() || '');
  protected readonly _query = signal('');
  protected readonly _visible = computed(() => {
    const query = this._query();
    return this.panes().filter((p) =>
      matchesSearch({ label: p.label(), keywords: p.keywords() }, query),
    );
  });

  /** The tab that takes Tab: the chosen pane's, or the first one shown when the search hid it. */
  protected readonly _tabbable = computed(() => {
    const visible = this._visible();
    const current = this.current();
    return visible.some((p) => p.paneId() === current) ? current : (visible[0]?.paneId() ?? '');
  });

  protected _choose(id: string): void {
    this.pane.set(id);
  }

  protected _chooseFirstMatch(event: Event): void {
    const first = this._visible()[0];
    if (!first) return;
    event.preventDefault();
    this._choose(first.paneId());
    this.#focusTab(first.paneId());
  }

  protected _onKey(event: KeyboardEvent): void {
    const panes = this._visible();
    const at = panes.findIndex((p) => p.paneId() === this._tabbable());
    const next = stepIndex(event.key, at, panes.length);
    if (next < 0) return;
    event.preventDefault();
    const id = panes[next].paneId();
    this._choose(id);
    this.#focusTab(id);
  }

  #focusTab(id: string): void {
    const index = this._visible().findIndex((p) => p.paneId() === id);
    const tab: HTMLElement | undefined = this.tabs()[index]?.nativeElement;
    tab?.focus();
  }
}
