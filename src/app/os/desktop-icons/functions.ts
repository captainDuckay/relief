import { MenuItem } from '../../../lib/relief';
import { Volume } from '../machine/models';

/** What can be done with a disk; only one that can be taken out is ejected. */
export const diskMenu = ({ removable }: Volume): MenuItem[] => [
  { value: 'open', label: 'Open' },
  ...(removable
    ? [{ divider: true }, { value: 'eject', label: 'Eject', icon: 'eject' as const }]
    : []),
];
