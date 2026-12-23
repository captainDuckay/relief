/** One page of a candidate list. */
export interface CandidatePage {
  readonly candidates: readonly string[];
  readonly chosen: number;
  readonly hasPrevious: boolean;
  readonly hasNext: boolean;
}

/** The size of the list and where its parts sit, in tiles. */
export interface CandidatesLayout {
  readonly width: number;
  readonly height: number;
  readonly hasPages: boolean;
}
