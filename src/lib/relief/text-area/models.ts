/** One wrapped line of a text area: its span of the text, by character index, and what it shows. */
export interface TextLine {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** Where a line sits in the area, in percent of the area's height. */
export interface LineBox {
  readonly top: number;
  readonly height: number;
}

/** Everything a text area draws, already resolved from its inputs and state. */
export interface TextAreaDrawing {
  readonly width: number;
  readonly rows: number;
  readonly lines: readonly TextLine[];
  readonly placeholder: string;
  readonly empty: boolean;
  readonly focused: boolean;
  readonly selection: readonly [number, number];
  readonly caretOn: boolean;
}
