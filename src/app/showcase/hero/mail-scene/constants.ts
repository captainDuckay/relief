import { DrawerDestination, FabMenuItem } from '../../../../lib/relief';
import { Letter } from './models';

export const MAILBOXES: readonly DrawerDestination[] = [
  { id: 'inbox', label: 'Inbox', icon: 'folder', badge: 3, section: 'Mailboxes' },
  { id: 'starred', label: 'Starred', icon: 'star' },
  { id: 'planes', label: 'Planes', icon: 'document', section: 'Yours' },
];

export const MAIL_ADDS: readonly FabMenuItem[] = [
  { id: 'plane', label: 'New plane', icon: 'document' },
  { id: 'note', label: 'New note', icon: 'type' },
  { id: 'alarm', label: 'Alarm', icon: 'clock' },
];

export const LETTERS: Readonly<Record<string, readonly Letter[]>> = {
  inbox: [
    { from: 'Grace', subject: 'Pale planes for Monday' },
    { from: 'Ada', subject: 'The tiles have shadows now' },
    { from: 'Linus', subject: 'Night tone, take two' },
  ],
  starred: [
    { from: 'Ada', subject: 'The tiles have shadows now' },
    { from: 'Margaret', subject: 'One bit is enough' },
  ],
  planes: [{ from: 'You', subject: 'Dunes under a moon' }],
};

export const DRAFT: Letter = { from: 'You', subject: 'Untitled plane' };
