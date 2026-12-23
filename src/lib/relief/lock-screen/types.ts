import { LockScreenUser } from './models';

/** What a typed password turned out to be. */
export type PasswordCheck = 'ok' | 'empty' | 'wrong' | 'unknown';

/** Asks the computer whether a password is right; rejects when it cannot tell. */
export type PasswordVerifier = (user: LockScreenUser, password: string) => Promise<boolean>;
