import { COMMANDS } from '../commands/constants';
import { keyGroups } from './functions';

describe('keyGroups', () => {
  it('keeps every command, once, under its heading', () => {
    const groups = keyGroups(COMMANDS, ({ id, label }) => ({
      id,
      label,
      keys: '',
      shared: '',
      changed: false,
    }));
    expect(new Set(groups.map(({ label }) => label)).size).toBe(groups.length);
    expect(groups.flatMap(({ rows }) => rows).length).toBe(COMMANDS.length);
    expect(groups[0].label).toBe(COMMANDS[0].group);
  });
});
