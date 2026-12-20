import { LockScreenUser } from '../../../lib/relief';

export const USERS: readonly LockScreenUser[] = [
  {
    id: 'ada',
    name: 'Ada Lovelace',
    password: '',
    hint: 'Any password will do for Ada.',
  },
  {
    id: 'charles',
    name: 'Charles Babbage',
    avatar: 'star',
    password: 'engine',
    hint: 'The password is engine.',
  },
  {
    id: 'guest',
    name: 'Guest',
    avatar: 'sparkle',
    password: '',
    hint: 'Type anything to come in.',
  },
];
