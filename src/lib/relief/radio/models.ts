export interface RadioOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface RadioOptionDrawing {
  readonly label: string;
  readonly checked: boolean;
  readonly pressed: boolean;
  readonly focusVisible: boolean;
  readonly disabled: boolean;
}
