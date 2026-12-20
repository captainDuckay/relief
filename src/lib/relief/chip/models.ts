import { IconName } from '../core/icons';

export interface ChipDrawing {
  readonly label: string;
  readonly icon: IconName | null;
  readonly selected: boolean;
  readonly pressed: boolean;
  readonly focusVisible: boolean;
  readonly disabled: boolean;
}
