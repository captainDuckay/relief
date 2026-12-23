import { BigIconName } from '../core/types';

/** One of the things to choose between, such as a program or a screen. */
export interface DialogChoice {
  readonly id: string;
  readonly label: string;
  readonly supporting?: string;
  readonly icon: BigIconName;
  /** The address of a program's own icon, shown as it is in place of `icon`. */
  readonly picture?: string;
}

/** What was chosen, and whether to do the same next time. */
export interface ChoiceMade {
  readonly choice: DialogChoice;
  readonly remember: boolean;
}

/** Everything a row of the choice dialog is drawn from, its width in tiles. */
export interface ChoiceRowFace {
  readonly width: number;
  readonly choice: DialogChoice;
  readonly checked: boolean;
  readonly focusVisible: boolean;
}
