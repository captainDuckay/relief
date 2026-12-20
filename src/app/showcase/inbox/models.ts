import { IconName } from '../../../lib/relief';

export interface Mail {
  readonly id: number;
  readonly from: string;
  readonly subject: string;
  readonly time: string;
  readonly icon: IconName;
  readonly unread: boolean;
  readonly flagged: boolean;
}
