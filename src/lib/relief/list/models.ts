import { IconName } from '../core/icons';

/** Everything a list item is drawn from, its width in tiles. */
export interface ListItemAppearance {
  readonly width: number;
  readonly headline: string;
  readonly supporting: string;
  readonly icon: IconName | null;
  readonly trailing: string;
  /** Selected or pressed: drawn inverted. */
  readonly highlighted: boolean;
  readonly hovered: boolean;
  readonly focusVisible: boolean;
  readonly divider: boolean;
}
