/** A printer that can be chosen. */
export interface PrintTarget {
  readonly id: string;
  readonly name: string;
  /** What it is doing: "Ready", "Out of paper". */
  readonly status?: string;
}

/** Everything a printer has to know. */
export interface PrintJob {
  readonly printer: string;
  readonly copies: number;
  /** The numbers of the pages, from 1, each once and in order. */
  readonly pages: readonly number[];
  readonly twoSided: boolean;
  readonly colour: boolean;
  readonly landscape: boolean;
  readonly paper: string;
}

/** What the picture of the job is drawn from. */
export interface PrintPreview {
  readonly landscape: boolean;
  readonly sheets: number;
  readonly twoSided: boolean;
}
