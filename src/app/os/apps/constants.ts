import { AppDefinition, DockEntry, WindowState } from './models';

export const APPS: readonly AppDefinition[] = [
  {
    id: 'finder',
    title: 'Relief HD',
    icon: 'disk',
    frame: { x: 8, y: 8, width: 236, height: 140 },
    minimizable: true,
    resizable: true,
    zoomable: true,
  },
  {
    id: 'documents',
    title: 'Documents',
    icon: 'folder',
    frame: { x: 60, y: 48, width: 210, height: 118 },
    minimizable: true,
    resizable: true,
    zoomable: true,
  },
  {
    id: 'readme',
    title: 'Read Me',
    icon: 'text',
    frame: { x: 24, y: 150, width: 200, height: 64 },
    minimizable: true,
    resizable: true,
    zoomable: true,
  },
  {
    id: 'notepad',
    title: 'Note Pad',
    icon: 'note',
    frame: { x: 40, y: 56, width: 180, height: 116 },
    minimizable: true,
    resizable: true,
    zoomable: true,
  },
  {
    id: 'calculator',
    title: 'Calculator',
    icon: 'calculator',
    frame: { x: 256, y: 60, width: 128, height: 0 },
    minimizable: false,
    resizable: false,
    zoomable: false,
  },
  {
    id: 'clipboard',
    title: 'Clipboard',
    icon: 'document',
    frame: { x: 232, y: 24, width: 170, height: 84 },
    minimizable: true,
    resizable: true,
    zoomable: false,
  },
  {
    id: 'settings',
    title: 'System Settings',
    icon: 'settings',
    frame: { x: 40, y: 16, width: 380, height: 196 },
    minimizable: true,
    resizable: true,
    zoomable: true,
  },
];

export const DEFAULT_WINDOWS: WindowState = {
  order: ['readme', 'calculator', 'finder'],
  minimized: [],
};

export const DOCK_ENTRIES: readonly DockEntry[] = [
  {
    id: 'finder',
    label: 'Relief HD',
    icon: 'disk',
    opens: 'finder',
    runs: ['finder', 'documents'],
  },
  { id: 'applications', label: 'Applications', icon: 'app' },
  { id: 'notepad', label: 'Note Pad', icon: 'note', opens: 'notepad' },
  {
    id: 'calculator',
    label: 'Calculator',
    icon: 'calculator',
    opens: 'calculator',
  },
  { id: 'browser', label: 'Web', icon: 'app', program: 'browser' },
  { id: 'terminal', label: 'Terminal', icon: 'terminal', program: 'terminal' },
  {
    id: 'settings',
    label: 'System Settings',
    icon: 'settings',
    opens: 'settings',
  },
  { id: 'trash', label: 'Trash', icon: 'trash' },
];

export const TRASH_DOCK_ID = 'trash';
export const APPLICATIONS_DOCK_ID = 'applications';

export const WINDOW_MARGIN_TILES = 4;
