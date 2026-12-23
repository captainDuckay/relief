import { DisplayPlace } from '../../../../lib/relief';
import { PROGRAM_PICTURES } from '../../../../stories/program-pictures';
import { DemoUser } from './models';
import {
  DisplaySettings,
  VpnConnection,
  BluetoothDevice,
  Program,
  SoftwareUpdate,
  WirelessNetwork,
} from '../models';

export const DEMO_PROGRAMS: readonly Program[] = [
  {
    id: 'browser',
    name: 'Web',
    icon: 'app',
    picture: PROGRAM_PICTURES.browser,
    keywords: ['internet', 'browser'],
  },
  {
    id: 'terminal',
    name: 'Terminal',
    icon: 'terminal',
    picture: PROGRAM_PICTURES.terminal,
    keywords: ['shell', 'command'],
  },
  {
    id: 'writer',
    name: 'Writer',
    icon: 'text',
    picture: PROGRAM_PICTURES.writer,
    keywords: ['office', 'document'],
  },
  { id: 'music', name: 'Music', icon: 'music', picture: PROGRAM_PICTURES.music },
  { id: 'photos', name: 'Photos', icon: 'picture', picture: PROGRAM_PICTURES.photos },
];

export const DEMO_USERS: readonly DemoUser[] = [
  { id: 'ada', name: 'Ada Lovelace', secret: '', hint: 'Any password will do for Ada.' },
  {
    id: 'charles',
    name: 'Charles Babbage',
    avatar: 'star',
    secret: 'engine',
    hint: 'The password is engine.',
  },
  {
    id: 'guest',
    name: 'Guest',
    avatar: 'sparkle',
    secret: '',
    hint: 'Type anything to come in.',
  },
];

/** What every password the demo asks for is. */
export const DEMO_PASSWORD = 'tiles';

export const DEMO_NETWORKS: readonly WirelessNetwork[] = [
  { id: 'moonlight', name: 'Moonlight', strength: 90, secured: true, state: 'connected' },
  { id: 'harbour', name: 'Harbour', strength: 65, secured: true, state: 'disconnected' },
  { id: 'cafe', name: 'Corner café', strength: 40, secured: false, state: 'disconnected' },
  { id: 'attic', name: 'Attic', strength: 15, secured: true, state: 'disconnected' },
];

export const DEMO_DEVICES: readonly BluetoothDevice[] = [
  { id: 'mouse', name: 'Desk mouse', icon: 'mouse', state: 'connected', battery: 70 },
  { id: 'keys', name: 'Travel keyboard', icon: 'keyboard', state: 'disconnected' },
  { id: 'phones', name: 'Headphones', icon: 'volume', state: 'disconnected' },
];

export const DEMO_DISPLAYS: readonly DisplayPlace[] = [
  { id: 'laptop', label: 'Laptop', x: 0, y: 440, width: 1600, height: 1000, primary: true },
  { id: 'desk', label: 'Desk screen', x: 1600, y: 0, width: 2560, height: 1440 },
];

export const DEMO_UPDATES: readonly SoftwareUpdate[] = [
  { id: 'web', name: 'Web', version: '128.3' },
  { id: 'fonts', name: 'Fonts', version: '2.14' },
  { id: 'kernel', name: 'System', version: '13.2' },
];

/** How long the demo pretends that things take. */
export const DEMO_WAIT_MS = 900;

export const DEMO_VPNS: readonly VpnConnection[] = [
  { id: 'work', name: 'Work', state: 'disconnected' },
  { id: 'home', name: 'Home', state: 'disconnected' },
];

export const DEMO_DISPLAY_SETTINGS: readonly DisplaySettings[] = [
  {
    id: 'laptop',
    mode: { resolution: '1600x1000', scale: 1, refreshRate: 60, rotation: 0 },
    resolutions: ['1600x1000', '1280x800'],
    scales: [1, 1.5, 2],
    refreshRates: [60],
  },
  {
    id: 'desk',
    mode: { resolution: '2560x1440', scale: 1, refreshRate: 60, rotation: 0 },
    resolutions: ['2560x1440', '1920x1080', '1280x720'],
    scales: [1, 1.5, 2],
    refreshRates: [60, 120, 144],
  },
];
