import { BigIconName } from '../core/types';

/** What a desktop icon shows, for drawing it. */
export interface DesktopIconFace {
  /** Null leaves room for a program's own picture. */
  readonly icon: BigIconName | null;
  readonly label: string;
  /** The most lines the name may take. */
  readonly labelLines: number;
  readonly selected: boolean;
  readonly focusVisible: boolean;
}
