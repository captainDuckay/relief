import { IconName } from '../core/icons';
import { FileColumnId } from './types';

export interface FileEntry {
  readonly id: string;
  readonly name: string;
  readonly icon: IconName;
  readonly kind: string;
  /** Size in kilobytes; folders leave it out. */
  readonly size?: number;
  readonly modified?: string;
}

/** A column of the list and where it starts, as a fraction of the list's width. */
export interface FileColumn {
  readonly id: FileColumnId;
  readonly label: string;
  readonly at: number;
  /** Right-aligned, against the list's right edge. */
  readonly right?: boolean;
}

/** The column the list is sorted by, and which way. */
export interface FileSort {
  readonly column: FileColumnId;
  readonly descending: boolean;
}
