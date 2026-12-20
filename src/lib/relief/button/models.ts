import { IconName } from '../core/icons';
import { ButtonSize, ButtonVariant } from './types';

/** The box of a button at one size, in pixels. */
export interface ButtonMetrics {
  readonly height: number;
  readonly pad: number;
  readonly radius: number;
}

export interface ButtonDrawing {
  readonly label: string;
  readonly variant: ButtonVariant;
  readonly size: ButtonSize;
  readonly icon: IconName | null;
  readonly pressed: boolean;
  readonly hovered: boolean;
  readonly focusVisible: boolean;
  readonly disabled: boolean;
}
