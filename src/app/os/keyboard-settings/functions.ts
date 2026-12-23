import { CommandDefinition } from '../commands/models';
import { KeyGroup, KeyRow } from './models';

/** The commands under the headings they have in the shortcut help, in the order they first come. */
export function keyGroups(
  commands: readonly CommandDefinition[],
  row: (command: CommandDefinition) => KeyRow,
): KeyGroup[] {
  const headings = [...new Set(commands.map(({ group }) => group))];
  return headings.map((label) => ({
    label,
    rows: commands.filter(({ group }) => group === label).map(row),
  }));
}
