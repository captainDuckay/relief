import { IconName } from '../core/icons';
import { TextSelection } from './types';

/** Where the text runs inside the frame: the icon's inset, the text's start, and the room kept at the end. */
export interface FieldInsets {
  readonly icon: number;
  readonly text: number;
  readonly end: number;
}

/** Everything a text field draws, already resolved from its inputs and state. */
export interface TextFieldDrawing {
  readonly width: number;
  readonly height: number;
  readonly search: boolean;
  readonly focused: boolean;
  readonly error: boolean;
  readonly disabled: boolean;
  readonly label: string;
  /** 0 with the label resting inside the field, 1 with it in the border. */
  readonly lift: number;
  readonly icon: IconName | null;
  readonly insets: FieldInsets;
  /** What is shown for the value: the text, or a dot per character of a password. */
  readonly text: string;
  readonly placeholder: string;
  readonly scroll: number;
  readonly selection: TextSelection;
  readonly caretOn: boolean;
  readonly clearBox: boolean;
  readonly support: string;
}
