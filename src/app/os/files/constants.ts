import { DesktopFile } from './models';

export const HD_ID = 'hd';
export const TRASH_ID = 'trash';
export const DESKTOP_ID = 'desktop';
export const DOCUMENTS_ID = 'documents';
export const APPLICATIONS_ID = 'applications';

export const HD_LABEL = 'Relief HD';
export const TRASH_LABEL = 'Trash';
export const FOLDER_KIND = 'Folder';
export const TEXT_KIND = 'Text';
export const NEW_FOLDER_NAME = 'untitled folder';
export const MODIFIED_TODAY = 'Today';
export const BYTES_PER_K = 1024;

export const INITIAL_FILES: readonly DesktopFile[] = [
  {
    id: APPLICATIONS_ID,
    name: 'Applications',
    icon: 'folder',
    kind: FOLDER_KIND,
    parent: HD_ID,
  },
  {
    id: DESKTOP_ID,
    name: 'Desktop',
    icon: 'folder',
    kind: FOLDER_KIND,
    parent: HD_ID,
  },
  {
    id: DOCUMENTS_ID,
    name: 'Documents',
    icon: 'folder',
    kind: FOLDER_KIND,
    parent: HD_ID,
  },
  {
    id: 'system',
    name: 'System',
    icon: 'folder',
    kind: FOLDER_KIND,
    parent: HD_ID,
  },
  {
    id: 'fonts',
    name: 'Fonts',
    icon: 'folder',
    kind: FOLDER_KIND,
    parent: 'system',
  },
  {
    id: 'app-calculator',
    name: 'Calculator',
    icon: 'plus',
    kind: 'Application',
    size: 64,
    parent: APPLICATIONS_ID,
    opens: 'calculator',
  },
  {
    id: 'app-notepad',
    name: 'Note Pad',
    icon: 'pen',
    kind: 'Application',
    size: 48,
    parent: APPLICATIONS_ID,
    opens: 'notepad',
  },
  {
    id: 'app-settings',
    name: 'System Settings',
    icon: 'sliders',
    kind: 'Application',
    size: 120,
    parent: APPLICATIONS_ID,
    opens: 'settings',
  },
  {
    id: 'app-paint',
    name: 'Paint',
    icon: 'sparkle',
    kind: 'Application',
    size: 380,
    parent: APPLICATIONS_ID,
  },
  {
    id: 'app-clock',
    name: 'Alarm Clock',
    icon: 'clock',
    kind: 'Application',
    size: 92,
    parent: APPLICATIONS_ID,
  },
  {
    id: 'read-me',
    name: 'Read Me',
    icon: 'document',
    kind: TEXT_KIND,
    size: 3,
    modified: 'Mon',
    parent: DESKTOP_ID,
    opens: 'readme',
  },
  {
    id: 'calculator-alias',
    name: 'Calculator',
    icon: 'plus',
    kind: 'Application',
    size: 1,
    parent: DESKTOP_ID,
    opens: 'calculator',
  },
  {
    id: 'pale-planes',
    name: 'Pale planes.txt',
    icon: 'document',
    kind: TEXT_KIND,
    size: 4,
    modified: 'Mon',
    parent: DOCUMENTS_ID,
    content:
      'Pale planes carry text best.\nThe tiles sit dark on a light ground, and every letter stays sharp.',
  },
  {
    id: 'night-notes',
    name: 'Night tone notes',
    icon: 'document',
    kind: TEXT_KIND,
    size: 12,
    modified: 'Tue',
    parent: DOCUMENTS_ID,
    content:
      'At night the plane goes dark and the tiles glow.\nTurn it on from the control centre.',
  },
  {
    id: 'dunes',
    name: 'Dunes.pict',
    icon: 'eye',
    kind: 'Picture',
    size: 86,
    modified: 'Wed',
    parent: DOCUMENTS_ID,
  },
  {
    id: 'letters',
    name: 'Letters',
    icon: 'folder',
    kind: FOLDER_KIND,
    parent: DOCUMENTS_ID,
  },
  {
    id: 'dear-ada',
    name: 'Dear Ada.txt',
    icon: 'document',
    kind: TEXT_KIND,
    size: 2,
    modified: 'Thu',
    parent: 'letters',
    content: 'Dear Ada,\nThe engine runs. Come and see it turn.\nCharles',
  },
  {
    id: 'hello-written',
    name: 'Hello, written.pict',
    icon: 'eye',
    kind: 'Picture',
    size: 23,
    modified: 'Thu',
    parent: DOCUMENTS_ID,
  },
  {
    id: 'budget',
    name: 'Budget 2027',
    icon: 'document',
    kind: 'Spreadsheet',
    size: 31,
    modified: 'Fri',
    parent: DOCUMENTS_ID,
  },
  {
    id: 'tile-shadows',
    name: 'Tile shadows.txt',
    icon: 'document',
    kind: TEXT_KIND,
    size: 2,
    modified: 'Sat',
    parent: DOCUMENTS_ID,
    content:
      'Each tile casts two shadows: a tight one of its own, and a broad one with its layer.',
  },
  {
    id: 'chime',
    name: 'Chime.snd',
    icon: 'bell',
    kind: 'Sound',
    size: 140,
    modified: 'Sun',
    parent: DOCUMENTS_ID,
  },
  {
    id: 'alarm',
    name: 'Alarm at 7.30',
    icon: 'clock',
    kind: 'Alarm',
    size: 1,
    modified: 'Sun',
    parent: DOCUMENTS_ID,
  },
  {
    id: 'wallpaper',
    name: 'Wallpaper.pict',
    icon: 'eye',
    kind: 'Picture',
    size: 512,
    modified: 'Mon',
    parent: DOCUMENTS_ID,
  },
  {
    id: 'old-wallpaper',
    name: 'Old wallpaper.pict',
    icon: 'eye',
    kind: 'Picture',
    size: 410,
    parent: TRASH_ID,
  },
];
