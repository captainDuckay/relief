import { Injectable, computed, inject, signal } from '@angular/core';
import { ReliefShortcuts } from '../../../lib/relief';
import { COMMANDS } from '../commands/constants';
import { CommandId } from '../commands/types';
import { commandKeys, sharedKeys } from './functions';
import { ChosenKeys } from './types';

/** The keys the person has given the desktop's commands in place of the ones they came with. */
@Injectable()
export class KeyChoices {
  readonly #shortcuts = inject(ReliefShortcuts);
  readonly #chosen = signal<ChosenKeys>({});

  /** The keys of every command that can have some, by its id; empty for none. */
  readonly keys = computed(() => commandKeys(COMMANDS, this.#chosen()));
  /** For every command whose keys do something else too, what that is. */
  readonly shared = computed(() =>
    sharedKeys(COMMANDS, this.keys(), (keys) => this.#shortcuts.format(keys)),
  );
  readonly changed = computed(() => Object.keys(this.#chosen()).length > 0);

  isChanged(command: CommandId): boolean {
    return command in this.#chosen();
  }

  choose(command: CommandId, keys: string): void {
    this.#chosen.update((chosen) => ({ ...chosen, [command]: keys }));
  }

  reset(command: CommandId): void {
    this.#chosen.update(({ [command]: _, ...others }) => others);
  }

  resetAll(): void {
    this.#chosen.set({});
  }
}
