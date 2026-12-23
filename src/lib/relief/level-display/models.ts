import { IconName } from '../core/icons';

/** A level that has just changed, such as the volume. A new object shows it again, even at the same value. */
export interface LevelReading {
  readonly icon: IconName;
  readonly label: string;
  /** From 0 to 100. */
  readonly value: number;
}
