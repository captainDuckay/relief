import { AppId } from '../apps/types';
import { IconName } from '../../../lib/relief';
import { CommandId, MenuSlot } from './types';

export interface CommandDefinition {
  readonly id: CommandId;
  readonly label: string;
  readonly icon?: IconName;
  readonly keys?: string;
  readonly shownKeys?: string;
  readonly group: string;
  readonly allowInInputs?: boolean;
}

export interface CommandHandler {
  run(): void;
  enabled?(): boolean;
}

export interface MenuLayout {
  readonly label: string;
  readonly slots: readonly MenuSlot[];
}

export interface CommandView {
  label(id: CommandId): string;
  shortcut(id: CommandId): string;
  icon(id: CommandId): IconName | undefined;
  enabled(id: CommandId): boolean;
}

/** A command that can be run now, and the app it belongs to. */
export interface ProvidedCommand {
  readonly handler: CommandHandler;
  readonly scope?: AppId;
}
