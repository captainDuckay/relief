import { IconName } from '../core/icons';

/** Someone who can sign in on the lock screen. */
export interface LockScreenUser {
  readonly id: string;
  readonly name: string;
  /** The picture in their avatar; `user` by default. */
  readonly avatar?: IconName;
  /** Their password; the lock screen's `password` when left out, and empty accepts anything. */
  readonly password?: string;
  /** Shown under their password field. */
  readonly hint?: string;
}
