import { IconName } from '../../../lib/relief';

export interface PaintTool {
  readonly id: string;
  readonly label: string;
  readonly icon: IconName;
}
