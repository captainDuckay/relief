import { DEFAULT_SHORTCUT_GROUP } from './constants';
import { KeyCombo, Shortcut, ShortcutEntry, ShortcutGroup } from './models';
import { Platform } from './types';

type Modifier = 'ctrl' | 'alt' | 'shift' | 'meta';

const modifierAliases: Record<string, Modifier | 'mod'> = {
  mod: 'mod',
  cmd: 'meta',
  command: 'meta',
  meta: 'meta',
  ctrl: 'ctrl',
  control: 'ctrl',
  alt: 'alt',
  option: 'alt',
  opt: 'alt',
  shift: 'shift',
};

/** Apple's order for modifier symbols, which is also the usual order for words elsewhere. */
const modifierOrder: readonly Modifier[] = ['ctrl', 'alt', 'shift', 'meta'];

const symbols: Record<Platform, Record<Modifier, string>> = {
  mac: { ctrl: '⌃', alt: '⌥', shift: '⇧', meta: '⌘' },
  other: { ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Win' },
};

const spokenModifiers: Record<Platform, Record<Modifier, string>> = {
  mac: { ctrl: 'Control', alt: 'Option', shift: 'Shift', meta: 'Command' },
  other: { ctrl: 'Control', alt: 'Alt', shift: 'Shift', meta: 'Windows' },
};

const keyNames: Record<string, { mac: string; other: string; spoken: string }> = {
  enter: { mac: 'Return', other: 'Enter', spoken: 'Return' },
  escape: { mac: 'Esc', other: 'Esc', spoken: 'Escape' },
  backspace: { mac: 'Delete', other: 'Backspace', spoken: 'Delete' },
  delete: { mac: 'Del', other: 'Del', spoken: 'Forward delete' },
  tab: { mac: 'Tab', other: 'Tab', spoken: 'Tab' },
  ' ': { mac: 'Space', other: 'Space', spoken: 'Space' },
  arrowleft: { mac: '←', other: '←', spoken: 'Left arrow' },
  arrowright: { mac: '→', other: '→', spoken: 'Right arrow' },
  arrowup: { mac: '↑', other: '↑', spoken: 'Up arrow' },
  arrowdown: { mac: '↓', other: '↓', spoken: 'Down arrow' },
  '/': { mac: '/', other: '/', spoken: 'Slash' },
  '?': { mac: '?', other: '?', spoken: 'Question mark' },
  ',': { mac: ',', other: ',', spoken: 'Comma' },
  '.': { mac: '.', other: '.', spoken: 'Period' },
};

const keyAliases: Record<string, string> = { space: ' ', esc: 'escape', return: 'enter' };

/**
 * Parses a combination such as `mod+shift+z`. The last part is the key;
 * `+` on its own (as in `mod++`) is the plus key.
 */
export function parseCombo(keys: string): KeyCombo {
  const lower = keys.trim().toLowerCase();
  const plusKey = lower.endsWith('++') || lower === '+';
  const parts = (plusKey ? lower.slice(0, -1) : lower).split('+').filter(Boolean);
  const key = plusKey ? '+' : (parts.pop() ?? '');
  const flags = { mod: false, ctrl: false, alt: false, shift: false, meta: false };
  for (const part of parts) {
    const modifier = modifierAliases[part];
    if (modifier) flags[modifier] = true;
  }
  return { key: keyAliases[key] ?? key, ...flags };
}

/** The modifiers a combination needs on a platform, with `mod` resolved. */
export function resolveModifiers(combo: KeyCombo, platform: Platform): Record<Modifier, boolean> {
  return {
    ctrl: combo.ctrl || (combo.mod && platform === 'other'),
    alt: combo.alt,
    shift: combo.shift,
    meta: combo.meta || (combo.mod && platform === 'mac'),
  };
}

const isSymbol = (key: string): boolean => key.length === 1 && !/[a-z0-9]/.test(key);

/**
 * The key an event names, lower case. Letters and digits fall back to the
 * physical key when a modifier turned them into something else, the way
 * Option+N on a Mac types a tilde.
 */
export function eventKey(event: Pick<KeyboardEvent, 'key' | 'code'>): string {
  const key = event.key.toLowerCase();
  if (/^[a-z0-9]$/.test(key)) return key;
  const physical = /^(?:Key([A-Z])|Digit(\d))$/.exec(event.code);
  if (physical) return (physical[1] ?? physical[2]).toLowerCase();
  return key;
}

export function matchesCombo(
  combo: KeyCombo,
  event: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>,
  platform: Platform,
): boolean {
  const want = resolveModifiers(combo, platform);
  const key = isSymbol(combo.key) ? event.key.toLowerCase() : eventKey(event);
  if (key !== combo.key) return false;
  // A symbol such as ? may need Shift to type: Shift does not count against it.
  const shiftMatches = isSymbol(combo.key) || want.shift === event.shiftKey;
  return (
    shiftMatches &&
    want.ctrl === event.ctrlKey &&
    want.alt === event.altKey &&
    want.meta === event.metaKey
  );
}

const keyLabel = (key: string, platform: Platform): string =>
  keyNames[key]?.[platform] ??
  (key.length === 1 ? key.toUpperCase() : key[0].toUpperCase() + key.slice(1));

/** One label per key, modifiers first: `['⇧', '⌘', 'Z']` or `['Ctrl', 'Shift', 'Z']`. */
export function comboKeycaps(combo: KeyCombo, platform: Platform): string[] {
  const mods = resolveModifiers(combo, platform);
  const symbolKey = isSymbol(combo.key);
  return [
    ...modifierOrder
      .filter((m) => mods[m] && !(m === 'shift' && symbolKey))
      .map((m) => symbols[platform][m]),
    keyLabel(combo.key, platform),
  ];
}

/** How a combination is written: `⇧⌘Z` on a Mac, `Ctrl+Shift+Z` elsewhere. */
export const formatCombo = (combo: KeyCombo, platform: Platform): string =>
  comboKeycaps(combo, platform).join(platform === 'mac' ? '' : '+');

/** How a combination is read aloud: `Command Shift Z`. */
export function spokenCombo(combo: KeyCombo, platform: Platform): string {
  const mods = resolveModifiers(combo, platform);
  const symbolKey = isSymbol(combo.key);
  const words = modifierOrder
    .filter((m) => mods[m] && !(m === 'shift' && symbolKey))
    .map((m) => spokenModifiers[platform][m]);
  return [...words, keyNames[combo.key]?.spoken ?? keyLabel(combo.key, platform)].join(' ');
}

/** Formats a combination string for a platform: `formatKeys('mod+n', 'mac')` is `⌘N`. */
export const formatKeys = (keys: string, platform: Platform): string =>
  formatCombo(parseCombo(keys), platform);

export function detectPlatform(platformHint: string): Platform {
  return /mac|iphone|ipad|ipod/i.test(platformHint) ? 'mac' : 'other';
}

export function isEditable(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el?.closest) return false;
  return !!el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
}

/** Whether a shortcut is live while `scope` is the active one. */
export const inScope = (shortcut: Pick<Shortcut, 'scope'>, scope: string | null): boolean =>
  !shortcut.scope || shortcut.scope === scope;

/**
 * The shortcut an event triggers: scoped shortcuts win over global ones,
 * and the latest registered wins among equals.
 */
export function findShortcut(
  shortcuts: readonly Shortcut[],
  event: KeyboardEvent,
  scope: string | null,
  platform: Platform,
): Shortcut | null {
  const typing = isEditable(event.target);
  const matches = shortcuts.filter(
    (s) =>
      inScope(s, scope) &&
      (!typing || s.allowInInputs) &&
      matchesCombo(parseCombo(s.keys), event, platform),
  );
  const scoped = matches.filter((s) => s.scope);
  return (scoped.length ? scoped : matches).at(-1) ?? null;
}

export function toEntry(shortcut: Shortcut, platform: Platform): ShortcutEntry {
  const combo = parseCombo(shortcut.keys);
  return {
    id: shortcut.id,
    label: shortcut.label,
    group: shortcut.group ?? DEFAULT_SHORTCUT_GROUP,
    scope: shortcut.scope ?? null,
    display: formatCombo(combo, platform),
    spoken: spokenCombo(combo, platform),
    keycaps: comboKeycaps(combo, platform),
  };
}

/** Entries under their group headings, groups in the order they first appear. */
export function groupEntries(entries: readonly ShortcutEntry[]): ShortcutGroup[] {
  const groups = new Map<string, ShortcutEntry[]>();
  for (const entry of entries) {
    const list = groups.get(entry.group) ?? [];
    list.push(entry);
    groups.set(entry.group, list);
  }
  return [...groups].map(([name, list]) => ({ name, entries: list }));
}
