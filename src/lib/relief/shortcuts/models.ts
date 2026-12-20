/** A key combination, parsed from a string such as `mod+shift+z`. */
export interface KeyCombo {
  /** The key, lower case: a letter, a digit, a symbol or a name such as `enter`. */
  readonly key: string;
  /** The platform's command key: ⌘ on a Mac, Ctrl elsewhere. */
  readonly mod: boolean;
  readonly ctrl: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
  readonly meta: boolean;
}

/** A keyboard shortcut handed to `ReliefShortcuts.register`. */
export interface Shortcut {
  readonly id: string;
  /**
   * The combination, modifiers first and joined with `+`: `mod+n`,
   * `mod+shift+z`, `alt+arrowup`, `?`. `mod` is ⌘ on a Mac and Ctrl elsewhere.
   */
  readonly keys: string;
  /** What it does, as the shortcut help lists it. */
  readonly label: string;
  /** The heading it is listed under; `General` by default. */
  readonly group?: string;
  /** Only active while this scope (an app or window) is active; always active when left out. */
  readonly scope?: string;
  /** Also fires while typing in a text field; off by default so typing is never taken over. */
  readonly allowInInputs?: boolean;
  run(event: KeyboardEvent): void;
}

/** A registered shortcut, ready to show. */
export interface ShortcutEntry {
  readonly id: string;
  readonly label: string;
  readonly group: string;
  readonly scope: string | null;
  /** How it is written on this platform: `⇧⌘Z` or `Ctrl+Shift+Z`. */
  readonly display: string;
  /** How it is read aloud: `Command Shift Z`. */
  readonly spoken: string;
  /** One label per key, for drawing keycaps. */
  readonly keycaps: readonly string[];
}

export interface ShortcutGroup {
  readonly name: string;
  readonly entries: readonly ShortcutEntry[];
}
