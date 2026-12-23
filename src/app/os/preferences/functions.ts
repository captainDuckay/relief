import {
  Bitmap,
  GRAPHITE_CHROMA,
  PATTERNS,
  RELIEF_HUES,
  ReliefContrast,
  ReliefHueName,
} from '../../../lib/relief';
import { CommandDefinition } from '../commands/models';
import { CommandId } from '../commands/types';
import { CONTRAST_STEPS, DENSE_BELOW_PX } from './constants';
import { ChosenKeys, Density, WallpaperPattern } from './types';

export const contrastFor = (brightness: number): ReliefContrast =>
  CONTRAST_STEPS.find(([from]) => brightness > from)?.[1] ?? 'ambient';

export const defaultDensity = (viewportWidth: number): Density =>
  viewportWidth < DENSE_BELOW_PX ? 'dense' : 'standard';

/** The colour of a deep plane, for programs that take one over from the desktop. */
export const accentColour = (hue: ReliefHueName): string =>
  hue === 'graphite'
    ? `oklch(0.51 ${GRAPHITE_CHROMA} ${RELIEF_HUES.violet})`
    : `oklch(0.51 0.105 ${RELIEF_HUES[hue]})`;

export function wallpaperBitmap(
  [width, height]: readonly number[],
  pattern: WallpaperPattern,
): Bitmap | null {
  if (pattern === 'plain' || !width || !height) return null;
  return new Bitmap(width, height).fillPattern(0, 0, width, height, PATTERNS[pattern]);
}

/** Commands whose keys belong to something else, such as undo in a text field, cannot be changed. */
const canHaveKeys = ({ shownKeys }: CommandDefinition): boolean => !shownKeys;

/** The keys of every command that can have some: the chosen ones, or the ones it came with. */
export const commandKeys = (
  commands: readonly CommandDefinition[],
  chosen: ChosenKeys,
): ReadonlyMap<CommandId, string> =>
  new Map(commands.filter(canHaveKeys).map(({ id, keys }) => [id, chosen[id] ?? keys ?? '']));

/** For every command that shares its keys, the label of another that has them. `written` makes two spellings of one combination the same. */
export function sharedKeys(
  commands: readonly CommandDefinition[],
  keys: ReadonlyMap<CommandId, string>,
  written: (keys: string) => string,
): ReadonlyMap<CommandId, string> {
  const users = commands.flatMap((command) => {
    const used = keys.get(command.id) ?? command.shownKeys;
    return used ? [{ command, written: written(used) }] : [];
  });
  return new Map(
    users.flatMap(({ command, written: own }) => {
      const other = users.find((user) => user.command !== command && user.written === own);
      return other ? [[command.id, other.command.label.replace('…', '')] as const] : [];
    }),
  );
}
