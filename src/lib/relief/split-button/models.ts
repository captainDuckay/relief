import { IconName } from '../core/icons';
import { ButtonMetrics } from '../button/models';
import { ButtonSize } from '../button/types';
import { SplitButtonVariant } from './types';

/** A button size, plus the tight inner radius and the chevron half's width. */
export interface SplitButtonMetrics extends ButtonMetrics {
  readonly inner: number;
  readonly more: number;
}

/** What both halves are drawn from. */
export interface SplitHalfState {
  readonly variant: SplitButtonVariant;
  readonly size: ButtonSize;
  readonly pressed: boolean;
  readonly hovered: boolean;
  readonly focusVisible: boolean;
  readonly disabled: boolean;
}

export interface SplitLeadDrawing extends SplitHalfState {
  readonly label: string;
  readonly icon: IconName | null;
}

export interface SplitMoreDrawing extends SplitHalfState {
  readonly open: boolean;
}
