import { IconName } from '../core/icons';
import { IconButtonVariant } from './types';

export interface IconButtonDrawing {
  readonly icon: IconName;
  readonly variant: IconButtonVariant;
  /** Undefined when the button is not a toggle. */
  readonly selected: boolean | undefined;
  readonly pressed: boolean;
  readonly hovered: boolean;
  readonly focusVisible: boolean;
  readonly disabled: boolean;
}
