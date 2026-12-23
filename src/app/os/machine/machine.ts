import { InjectionToken, Signal, Type, WritableSignal } from '@angular/core';
import {
  ChoiceMade,
  DisplayPlace,
  LockScreenUser,
  NotificationActed,
  PermissionAnswer,
  PrintJob,
  ReliefNotification,
} from '../../../lib/relief';
import {
  Battery,
  BluetoothDevice,
  Composing,
  CaptureAsk,
  Captured,
  FilesChosen,
  PasswordGiven,
  Volume,
  KeyboardLayout,
  MachineFact,
  NowPlaying,
  OpeningKind,
  Printer,
  Program,
  ProgramWindow,
  Recording,
  SoftwareUpdate,
  SoundDevice,
  TrayItem,
  WindowAsk,
  WirelessNetwork,
  Blocker,
  DisplayMode,
  DisplaySettings,
  DesktopLook,
  NewPerson,
  NightColours,
  ProgramRule,
  VpnConnection,
} from './models';
import { ProgramUse, ProgramRequest, UpdateState } from './types';

/**
 * Everything the desktop needs from the computer it runs on. The desktop only
 * knows these classes; `demo/` plays a computer in the browser, and a real one
 * provides its own. A writable signal is a setting: the desktop writes it, and
 * the computer watches it and writes it back when it changes by other means.
 */

/** Help with seeing, moving and typing. */
export abstract class Assistance {
  abstract readonly moreContrast: WritableSignal<boolean>;
  abstract readonly lessMotion: WritableSignal<boolean>;
  /** Modifier keys can be pressed one after the other instead of together. */
  abstract readonly stickyKeys: WritableSignal<boolean>;
  /** A key has to be held for a moment before it counts. */
  abstract readonly slowKeys: WritableSignal<boolean>;
  abstract readonly screenReader: WritableSignal<boolean>;
  abstract readonly screenKeyboard: WritableSignal<boolean>;
  /** How many times larger the part around the pointer is shown; 1 is off. */
  abstract readonly zoom: WritableSignal<number>;
}

/**
 * Whether the desktop is locked. The desktop writes it when it locks and
 * unlocks. The computer writes true when it wants to be locked, such as when
 * the lid closes; while it is true nothing but the lock screen is shown or
 * gets keys, and the computer sleeps only once the lock screen is there.
 */
export abstract class SessionLock {
  abstract readonly locked: WritableSignal<boolean>;
}

/** Tells programs how the desktop looks, for those that can follow it. */
export abstract class ProgramLook {
  abstract follow(look: DesktopLook): void;
}

/** What each program may use, and which start when a person signs in. */
export abstract class ProgramRules {
  abstract readonly rules: Signal<readonly ProgramRule[]>;
  abstract allow(program: string, use: ProgramUse, allowed: boolean): void;
  abstract startAtSignIn(program: string, starts: boolean): void;
}

/** The programs on the computer, and the windows they have open. */
export abstract class Programs {
  abstract readonly installed: Signal<readonly Program[]>;
  abstract readonly windows: Signal<readonly ProgramWindow[]>;
  /** What a program last asked for one of its windows; every new ask is a new object. */
  abstract readonly asked: Signal<WindowAsk | null>;
  abstract launch(program: string): void;
  /** Asks a window to close. It stays in `windows` until its program lets it go. */
  abstract close(window: number): void;
  /** Ends the program of a window that does not answer. */
  abstract stop(window: number): void;
  /** Gives a window the keyboard, or takes it back for the desktop. */
  abstract focus(window: number | null): void;
  /** How much room a window's content has now, in pixels. */
  abstract resize(window: number, width: number, height: number): void;
}

/**
 * Draws a program's window in the demo, inside the element the program's
 * surface belongs to. A computer that draws surfaces itself does not provide it.
 */
export const PROGRAM_CONTENT = new InjectionToken<Type<unknown>>('What a program draws');

/** Icons that programs put in the menu bar. */
export abstract class Tray {
  abstract readonly items: Signal<readonly TrayItem[]>;
  /** The icon of an item that `activates` was pressed. */
  abstract activate(item: string): void;
  /** An item was chosen from the icon's menu. */
  abstract choose(item: string, value: string): void;
}

/** What programs and the system ask the person at the computer, one at a time. */
export abstract class Requests {
  abstract readonly current: Signal<ProgramRequest | null>;
  /** `given.person` and `given.name` answer `people` and `nameLabel` of the request. */
  abstract givePassword(request: number, given: PasswordGiven): void;
  abstract choose(request: number, made: ChoiceMade): void;
  abstract permit(request: number, answer: PermissionAnswer): void;
  /** The person sees the same code on the device. */
  abstract confirmPairing(request: number): void;
  abstract print(request: number, job: PrintJob): void;
  abstract giveFiles(request: number, chosen: FilesChosen): void;
  abstract cancel(request: number): void;
}

/** Disks and cards in the computer, beside the one it runs from. */
export abstract class Disks {
  abstract readonly volumes: Signal<readonly Volume[]>;
  abstract open(volume: string): void;
  /** True once it can be taken out; false while something still uses it. */
  abstract eject(volume: string): Promise<boolean>;
}

/**
 * Notifications from programs. One that comes again under the same id takes
 * the place of the one that is there. The computer keeps the ones back that a
 * program may not send.
 */
export abstract class ProgramNotifications {
  abstract readonly items: Signal<readonly ReliefNotification[]>;
  abstract act(acted: NotificationActed): void;
  /** The card of one that `opens` was pressed. */
  abstract open(notification: string): void;
  /** The person closed it, or its time was up. */
  abstract dismiss(notification: string): void;
}

export abstract class Network {
  abstract readonly wired: Signal<boolean>;
  abstract readonly wireless: WritableSignal<boolean>;
  abstract readonly networks: Signal<readonly WirelessNetwork[]>;
  /** Asks for the password itself, through `Requests`, when it needs one. */
  abstract join(network: string): void;
  /** Joins a network that does not say its name; asks for the password as `join` does. */
  abstract joinHidden(name: string): void;
  /** The network wants the person to sign in on a page of its own before it lets anything through. */
  abstract readonly wantsSignIn: Signal<boolean>;
  /** Opens that page. */
  abstract signIn(): void;
  abstract readonly vpns: Signal<readonly VpnConnection[]>;
  abstract switchVpn(vpn: string, on: boolean): void;
  abstract leave(): void;
}

export abstract class Bluetooth {
  abstract readonly on: WritableSignal<boolean>;
  abstract readonly devices: Signal<readonly BluetoothDevice[]>;
  abstract connect(device: string): void;
  abstract disconnect(device: string): void;
}

export abstract class Sound {
  /** From 0 to 100. */
  abstract readonly volume: WritableSignal<number>;
  abstract readonly muted: WritableSignal<boolean>;
  abstract readonly microphone: WritableSignal<number>;
  abstract readonly outputs: Signal<readonly SoundDevice[]>;
  abstract readonly inputs: Signal<readonly SoundDevice[]>;
  abstract readonly output: WritableSignal<string>;
  abstract readonly input: WritableSignal<string>;
}

/** Music and films, whichever program plays them. */
export abstract class Players {
  /** The one that played last; null when there is nothing to play. */
  abstract readonly current: Signal<NowPlaying | null>;
  /** Plays what is paused, and pauses what plays. */
  abstract toggle(): void;
  /** Goes to another place in it, from 0 to 100. */
  abstract seek(progress: number): void;
  /** Brings the program that plays it to the front. */
  abstract show(): void;
  abstract next(): void;
  abstract previous(): void;
}

export abstract class Displays {
  /** From 0 to 100. */
  abstract readonly brightness: WritableSignal<number>;
  abstract readonly places: WritableSignal<readonly DisplayPlace[]>;
  /** What each display can do and how it is set, by the id of its place. */
  abstract readonly settings: Signal<readonly DisplaySettings[]>;
  abstract change(display: string, mode: Partial<DisplayMode>): void;
  /** Whether the computer can warm the colours of its displays. */
  abstract readonly canWarm: Signal<boolean>;
  /** Warmer colours in the evening. The computer changes the light, not the desktop. */
  abstract readonly nightColours: WritableSignal<NightColours>;
}

export abstract class Power {
  /** Null on a computer without one. */
  abstract readonly battery: Signal<Battery | null>;
  /** Minutes without use before the screen locks and goes dark; 0 never. */
  abstract readonly darkAfter: WritableSignal<number>;
  abstract readonly saving: WritableSignal<boolean>;
  /** What does not want the screen to go dark now, such as a program that shows a film. */
  abstract readonly keepsAwake: Signal<readonly Blocker[]>;
  /** The screen is off. The desktop turns it off when nobody is there, and on when it is touched. */
  abstract readonly screenOff: WritableSignal<boolean>;
  /** Programs that would lose something if the computer stopped now. */
  abstract readonly blockers: Signal<readonly Blocker[]>;
  /** Some computers do not wake up again, and say so. */
  abstract readonly canSleep: Signal<boolean>;
  abstract sleep(): void;
  abstract restart(): void;
  abstract shutDown(): void;
}

/** Who can sign in. Passwords are checked by the computer and never held by the desktop. */
export abstract class Accounts {
  abstract readonly users: Signal<readonly LockScreenUser[]>;
  abstract verify(user: LockScreenUser, password: string): Promise<boolean>;
  /** The id of the person who is signed in without a password when the computer starts; empty for nobody. */
  abstract readonly signsInAtStart: Signal<string>;
  /** These ask for a password themselves, through `Requests`, and tell whether it was done. */
  abstract add(person: NewPerson): Promise<boolean>;
  abstract remove(user: string): Promise<boolean>;
  abstract signInAtStart(user: string): Promise<boolean>;
  /** False when `current` is not the password. */
  abstract changePassword(user: string, current: string, next: string): Promise<boolean>;
}

export abstract class InputDevices {
  abstract readonly layouts: Signal<readonly KeyboardLayout[]>;
  abstract readonly layout: WritableSignal<string>;
  /**
   * Types a key of the screen keyboard, by its name in `KeyboardEvent.key`, as
   * a real one would: in the program in front, or in the desktop's own field.
   */
  abstract type(key: string): void;
  abstract readonly repeatSpeed: WritableSignal<number>;
  abstract readonly pointerSpeed: WritableSignal<number>;
  abstract readonly hasTouchpad: Signal<boolean>;
  abstract readonly tapToClick: WritableSignal<boolean>;
  /** The content follows the fingers. */
  abstract readonly naturalScrolling: WritableSignal<boolean>;
}

/**
 * What types the scripts that have more characters than a keyboard has keys.
 * It reads the keys, and writes into the program that has the focus.
 */
export abstract class InputMethod {
  /** The word on its way into the text; null while there is nothing to choose. */
  abstract readonly composing: Signal<Composing | null>;
  /** Marks a choice on this page, counted from 0, without taking it. */
  abstract highlight(index: number): void;
  /** Puts a choice on this page in the text. */
  abstract choose(index: number): void;
  abstract turnPage(step: -1 | 1): void;
  /** Leaves the text as it was typed. */
  abstract cancel(): void;
}

export abstract class Printers {
  abstract readonly printers: Signal<readonly Printer[]>;
  /** The id of the printer used when none is chosen. */
  abstract readonly preferred: WritableSignal<string>;
}

export abstract class ComputerClock {
  abstract readonly timeZones: Signal<readonly string[]>;
  abstract readonly timeZone: WritableSignal<string>;
  /** Set from the internet. */
  abstract readonly automatic: WritableSignal<boolean>;
}

/** Which program opens what. */
export abstract class Openers {
  abstract readonly kinds: Signal<readonly OpeningKind[]>;
  abstract choose(kind: string, program: string): void;
}

export abstract class Software {
  abstract readonly facts: Signal<readonly MachineFact[]>;
  abstract readonly updates: Signal<readonly SoftwareUpdate[]>;
  abstract readonly state: Signal<UpdateState>;
  abstract check(): void;
  /** Asks for the password itself, through `Requests`. */
  abstract install(): void;
}

/** Pictures and recordings of the screen. */
export abstract class Capture {
  /** The one being made now. */
  abstract readonly recording: Signal<Recording | null>;
  /**
   * Resolves once it is made: a picture at once, a recording when it is
   * stopped. Null when it could not be made. The desktop has taken its own
   * tools off the screen before it asks.
   */
  abstract take(ask: CaptureAsk): Promise<Captured | null>;
  abstract stop(): void;
  /** Opens what was made. */
  abstract show(captured: string): void;
  abstract remove(captured: string): void;
}
