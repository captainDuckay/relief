import { IconName } from '../core/icons';

/** Something the computer can do when you are done with it. */
export interface PowerChoice {
  readonly id: string;
  /** A verb: "Shut down". */
  readonly label: string;
  readonly icon?: IconName;
}

/** A program that is not finished. */
export interface PowerBlocker {
  readonly name: string;
  /** What it says about that: "Two letters are not saved." */
  readonly reason?: string;
}
