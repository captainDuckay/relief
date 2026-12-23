import { Provider } from '@angular/core';
import {
  Assistance,
  ProgramLook,
  ProgramRules,
  SessionLock,
  Accounts,
  Bluetooth,
  Capture,
  ComputerClock,
  Disks,
  Displays,
  InputDevices,
  InputMethod,
  Network,
  Openers,
  PROGRAM_CONTENT,
  Players,
  Power,
  Printers,
  ProgramNotifications,
  Programs,
  Requests,
  Software,
  Sound,
  Tray,
} from '../machine';
import { DemoBluetooth } from './demo-bluetooth';
import { DemoCapture } from './demo-capture';
import { DemoDisks } from './demo-disks';
import { DemoNetwork } from './demo-network';
import { DemoProgram } from './demo-program/demo-program';
import { DemoProgramLook } from './demo-program-look';
import { DemoProgramNotifications } from './demo-program-notifications';
import { DemoPrograms } from './demo-programs';
import { DemoInputMethod } from './demo-input-method';
import { DemoAssistance } from './demo-assistance';
import { DemoProgramRules } from './demo-rules';
import { DemoRequests } from './demo-requests';
import {
  DemoAccounts,
  DemoClock,
  DemoDisplays,
  DemoInputDevices,
  DemoOpeners,
  DemoPower,
  DemoPrinters,
  DemoSound,
} from './demo-settings';
import { DemoPlayers } from './demo-players';
import { DemoSessionLock } from './demo-session-lock';
import { DemoTyping } from './demo-typing';
import { DemoTray } from './demo-tray';
import { DemoSoftware } from './demo-software';

/** A computer played in the browser. A real one provides its own of each. */
export const provideDemoMachine = (): Provider[] => [
  DemoRequests,
  DemoPrograms,
  DemoProgramLook,
  DemoProgramNotifications,
  DemoTyping,
  { provide: PROGRAM_CONTENT, useValue: DemoProgram },
  { provide: Requests, useExisting: DemoRequests },
  { provide: Programs, useExisting: DemoPrograms },
  { provide: ProgramNotifications, useExisting: DemoProgramNotifications },
  { provide: ProgramLook, useExisting: DemoProgramLook },
  { provide: SessionLock, useClass: DemoSessionLock },
  { provide: Tray, useClass: DemoTray },
  { provide: Assistance, useClass: DemoAssistance },
  { provide: ProgramRules, useClass: DemoProgramRules },
  { provide: Capture, useClass: DemoCapture },
  { provide: Disks, useClass: DemoDisks },
  { provide: Network, useClass: DemoNetwork },
  { provide: Bluetooth, useClass: DemoBluetooth },
  { provide: Sound, useClass: DemoSound },
  { provide: Players, useClass: DemoPlayers },
  { provide: Displays, useClass: DemoDisplays },
  { provide: Power, useClass: DemoPower },
  { provide: Accounts, useClass: DemoAccounts },
  { provide: InputDevices, useClass: DemoInputDevices },
  { provide: InputMethod, useClass: DemoInputMethod },
  { provide: Printers, useClass: DemoPrinters },
  { provide: ComputerClock, useClass: DemoClock },
  { provide: Openers, useClass: DemoOpeners },
  { provide: Software, useClass: DemoSoftware },
];
