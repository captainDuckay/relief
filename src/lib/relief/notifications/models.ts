import { IconName } from '../core/icons';

export interface ReliefNotification {
  readonly id: string;
  readonly title: string;
  readonly body?: string;
  readonly icon?: IconName;
  /** Small text at the top right, such as "now". */
  readonly time?: string;
}
