import { eventKey } from '../shortcuts/functions';
import { Platform } from '../shortcuts/types';

type KeyPress = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>;

const MODIFIER_KEYS: ReadonlySet<string> = new Set([
  'control',
  'alt',
  'altgraph',
  'shift',
  'meta',
  'capslock',
  'dead',
  'unidentified',
]);

const FUNCTION_KEY = /^f\d{1,2}$/;
const SYMBOL = /^[^a-z0-9]$/;

/**
 * The combination a key press makes, as `ReliefShortcuts` takes it:
 * `mod+shift+z`. Null while only modifiers are held.
 */
export function pressedKeys(event: KeyPress, platform: Platform): string | null {
  const key = eventKey(event);
  if (MODIFIER_KEYS.has(key)) return null;
  const [command, other] = platform === 'mac' ? ['ctrl', 'mod'] : ['mod', 'meta'];
  return [
    event.ctrlKey && command,
    event.altKey && 'alt',
    event.shiftKey && !SYMBOL.test(key) && 'shift',
    event.metaKey && other,
    key === ' ' ? 'space' : key,
  ]
    .filter(Boolean)
    .join('+');
}

/** Whether the combination can be told from typing: it has a modifier other than Shift, or is a function key. */
export const isDistinct = (keys: string): boolean =>
  /(^|\+)(mod|ctrl|alt|meta)\+/.test(keys) || FUNCTION_KEY.test(keys);
