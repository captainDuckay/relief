import { CommandId } from '../commands/types';

/** A command whose keys can be changed. */
export interface KeyRow {
  readonly id: CommandId;
  readonly label: string;
  readonly keys: string;
  /** What else the keys do; empty when nothing. */
  readonly shared: string;
  readonly changed: boolean;
}

export interface KeyGroup {
  readonly label: string;
  readonly rows: readonly KeyRow[];
}
