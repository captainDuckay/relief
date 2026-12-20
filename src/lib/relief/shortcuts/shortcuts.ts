import { DOCUMENT, DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import {
  detectPlatform,
  findShortcut,
  formatKeys,
  groupEntries,
  inScope,
  toEntry,
} from './functions';
import { Shortcut } from './models';
import { Platform } from './types';

/**
 * The keyboard shortcuts of the whole system. Register a shortcut with a
 * combination such as `mod+n` (⌘N on a Mac, Ctrl+N elsewhere); scope it to
 * an app or window so it only fires while that scope is active. Typing in a
 * text field is left alone unless a shortcut allows it. `rl-shortcut-help`
 * lists what is registered.
 */
@Injectable({ providedIn: 'root' })
export class ReliefShortcuts {
  readonly #document = inject(DOCUMENT);
  readonly #shortcuts = signal<readonly Shortcut[]>([]);

  /** Whose conventions to show and match. Detected from the browser; set it to override. */
  readonly platform = signal<Platform>(
    detectPlatform(this.#document.defaultView?.navigator.platform ?? ''),
  );
  /** The active app or window. Scoped shortcuts fire only while their scope is active. */
  readonly activeScope = signal<string | null>(null);

  /** Every registered shortcut, as the platform writes it. */
  readonly entries = computed(() => this.#shortcuts().map((s) => toEntry(s, this.platform())));
  /** The shortcuts that fire now: global ones and those of the active scope. */
  readonly activeEntries = computed(() => {
    const scope = this.activeScope();
    return this.entries().filter((e) => inScope({ scope: e.scope ?? undefined }, scope));
  });
  /** The active shortcuts under their group headings. */
  readonly groups = computed(() => groupEntries(this.activeEntries()));

  readonly #listening = (() => {
    const onKey = (event: KeyboardEvent) => this.handle(event);
    this.#document.addEventListener('keydown', onKey);
    inject(DestroyRef).onDestroy(() => this.#document.removeEventListener('keydown', onKey));
    return true;
  })();

  /** Adds shortcuts; call the returned function to take them away again. */
  register(...shortcuts: Shortcut[]): () => void {
    this.#shortcuts.update((all) => [...all, ...shortcuts]);
    return () => this.#shortcuts.update((all) => all.filter((s) => !shortcuts.includes(s)));
  }

  /** How a combination is written on this platform: `format('mod+shift+z')` is `⇧⌘Z` on a Mac. */
  format(keys: string): string {
    return formatKeys(keys, this.platform());
  }

  /** Runs the shortcut a key press triggers, if any; returns whether one ran. */
  handle(event: KeyboardEvent): boolean {
    if (event.defaultPrevented || event.repeat) return false;
    const shortcut = findShortcut(this.#shortcuts(), event, this.activeScope(), this.platform());
    if (!shortcut) return false;
    event.preventDefault();
    shortcut.run(event);
    return true;
  }
}
