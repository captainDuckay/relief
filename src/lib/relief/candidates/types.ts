/** The page before, or the one after. */
export type PageStep = -1 | 1;

/** What a key does while candidates are shown: pick one, move to one, turn the page, or leave. */
export type CandidateMove =
  | { readonly do: 'pick' | 'choose'; readonly index: number }
  | { readonly do: 'turn'; readonly step: PageStep }
  | { readonly do: 'leave' };
