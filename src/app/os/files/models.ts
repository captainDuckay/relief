import { FileEntry } from '../../../lib/relief';
import { AppId } from '../apps/types';

export interface DesktopFile extends FileEntry {
  readonly parent: string;
  readonly content?: string;
  readonly opens?: AppId;
}

export interface TrashSummary {
  readonly count: number;
  readonly sizeK: number;
}
