import { IconName } from '../core/icons';

export interface ButtonGroupOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: IconName;
}

/** The radii of a shape's leading and trailing corners, in pixels. */
export interface SideRadii {
  readonly left: number;
  readonly right: number;
}

export interface ButtonGroupItemDrawing {
  readonly label: string;
  readonly icon: IconName | undefined;
  readonly width: number;
  readonly radii: SideRadii;
  readonly solid: boolean;
  readonly hovered: boolean;
  readonly focusVisible: boolean;
}
