import { KeyAction, KeyPicture } from './types';

/** The letters and signs of one keyboard layout, three rows of each. */
export interface ScreenLayout {
  readonly letters: readonly string[];
  readonly signs: readonly string[];
  readonly moreSigns: readonly string[];
  /** The keys after the letters of the third row, and what Shift makes of them. */
  readonly marks: string;
  readonly shiftedMarks: string;
}

export interface ScreenKey {
  readonly id: string;
  /** Read aloud. */
  readonly label: string;
  readonly action: KeyAction;
  /** The name of the key as in `KeyboardEvent.key`, when it types. */
  readonly key: string;
  /** Drawn on the key; empty with a picture. */
  readonly text: string;
  readonly picture?: KeyPicture;
  /** Width in half keys. */
  readonly halves: number;
  /** Goes on for as long as it is held. */
  readonly repeats?: boolean;
  /** Set for a key that stays down. */
  readonly down?: boolean;
}

/** How large the keys are, in tiles. */
export interface KeySize {
  readonly half: number;
  readonly height: number;
}

/** What a key shows, for drawing it. */
export interface KeyFace {
  readonly key: ScreenKey;
  readonly width: number;
  readonly height: number;
  readonly pressed: boolean;
  readonly focusVisible: boolean;
}
