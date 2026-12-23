import {
  BigIconName,
  CaptureKind,
  ClientBox,
  DialogChoice,
  FileDialogMode,
  IconName,
  MenuItem,
  FileFilter,
  PairingMode,
  PasswordPerson,
} from '../../../lib/relief';
import {
  DisplayRotation,
  NightColoursWhen,
  ProgramUse,
  ConnectionState,
  WindowWish,
} from './types';

/** A program installed on the machine. Its icon is its own and is shown as it is. */
export interface Program {
  readonly id: string;
  readonly name: string;
  /** Stands in for a program without a picture. */
  readonly icon: BigIconName;
  readonly picture?: string;
  readonly keywords?: readonly string[];
}

/** A window a program has opened. Everything inside its frame is drawn by the program. */
export interface ProgramWindow {
  readonly id: number;
  readonly program: string;
  readonly title: string;
  /** The size the program chose for its content when it opened, in pixels. */
  readonly width: number;
  readonly height: number;
  /** The smallest the program can draw its content, in pixels. */
  readonly minWidth: number;
  readonly minHeight: number;
  /** The program draws its content in one size only. */
  readonly fixedSize?: boolean;
  readonly fullscreen: boolean;
  /** The program draws its own title bar and will not leave it to the desktop. */
  readonly ownBar?: boolean;
  /** The program has not answered for a while. */
  readonly stuck?: boolean;
  /** The program wants to be looked at. */
  readonly attention: boolean;
}

/** Something outside the desktop that needs a password before it can go on. */
export interface PasswordRequest {
  readonly kind: 'password';
  readonly id: number;
  readonly title: string;
  readonly message: string;
  readonly detail?: string;
  readonly confirmLabel: string;
  /** Why the last password did not do. */
  readonly error?: string;
  readonly checking?: boolean;
  /** Whose password will do, when there is a choice. */
  readonly people?: readonly PasswordPerson[];
  /** What a name that is asked for too is called, such as a network's "User name". */
  readonly nameLabel?: string;
}

/** The answer to a `PasswordRequest`. */
export interface PasswordGiven {
  readonly password: string;
  /** The id of one of its `people`. */
  readonly person?: string;
  readonly name?: string;
}

/** A program that needs the person to choose, such as what to share. */
export interface ChoiceRequest {
  readonly kind: 'choice';
  readonly id: number;
  readonly title: string;
  readonly message?: string;
  readonly confirmLabel: string;
  readonly rememberLabel?: string;
  readonly choices: readonly DialogChoice[];
}

/** A program that wants to use something it needs leave for. */
export interface PermissionRequest {
  readonly kind: 'permission';
  readonly id: number;
  readonly program: Program;
  readonly use: ProgramUse;
  /** What the program says it is for. */
  readonly reason?: string;
}

/** A device about to be paired, and the code that proves which one it is. */
export interface PairingRequest {
  readonly kind: 'pairing';
  readonly id: number;
  readonly device: string;
  readonly code: string;
  readonly mode: PairingMode;
}

/** Something a program wants on paper. */
export interface PrintRequest {
  readonly kind: 'print';
  readonly id: number;
  readonly document: string;
  readonly pages: number;
}

/** A program that wants files to open, a place to save one, or a folder. */
export interface FileRequest {
  readonly kind: 'file';
  readonly id: number;
  readonly mode: FileDialogMode;
  readonly title?: string;
  readonly confirmLabel?: string;
  /** The name to save under, to begin with. */
  readonly name?: string;
  /** The id of the folder to begin in. */
  readonly folder?: string;
  /** More than one file will do. */
  readonly several?: boolean;
  /** The kinds of files the program can use. They help; the person may still get another in. */
  readonly filters?: readonly FileFilter[];
  /** The id of the kind to begin with. */
  readonly filter?: string;
}

/** One file, or a place for one. A folder has no name. */
export interface FileChosen {
  readonly folder: string;
  readonly name: string;
  /** The folders from the top down to the file, joined with `/`. */
  readonly path: string;
}

/** The answer to a `FileRequest`. */
export interface FilesChosen {
  readonly files: readonly FileChosen[];
  /** The id of the kind that was shown. */
  readonly filter?: string;
}

/** Something that holds the computer back. */
export interface Blocker {
  /** The program, or the part of the system. */
  readonly name: string;
  /** What it says about it itself. */
  readonly reason?: string;
}

/** What programs can take over from the desktop. */
export interface DesktopLook {
  readonly dark: boolean;
  /** The colour of the desktop, as CSS writes it. */
  readonly accent: string;
  readonly moreContrast: boolean;
  readonly lessMotion: boolean;
}

/** A disk or a card in the computer, beside the one it runs from. */
export interface Volume {
  readonly id: string;
  readonly name: string;
  /** It can be taken out. */
  readonly removable: boolean;
  /** Its size and what is free, in words. */
  readonly space: string;
}

export interface WirelessNetwork {
  readonly id: string;
  readonly name: string;
  /** From 0 to 100. */
  readonly strength: number;
  readonly secured: boolean;
  readonly state: ConnectionState;
}

export interface BluetoothDevice {
  readonly id: string;
  readonly name: string;
  readonly icon: IconName;
  readonly state: ConnectionState;
  /** From 0 to 100, for a device that tells. */
  readonly battery?: number;
}

export interface SoundDevice {
  readonly id: string;
  readonly name: string;
}

export interface Battery {
  /** From 0 to 100. */
  readonly level: number;
  readonly charging: boolean;
  readonly minutesLeft: number | null;
}

export interface Printer {
  readonly id: string;
  readonly name: string;
  readonly status: string;
}

/** A word being typed with an input method, and one page of what it can be. */
export interface Composing {
  /** As it was typed. */
  readonly text: string;
  /** Where it stands, in pixels of the screen. The choices are listed under it. */
  readonly at: ClientBox;
  /** Nine at most, one for each of the keys 1 to 9. */
  readonly candidates: readonly string[];
  /** The one that is marked, counted from 0. */
  readonly chosen: number;
  readonly hasPrevious: boolean;
  readonly hasNext: boolean;
}

export interface KeyboardLayout {
  readonly id: string;
  readonly name: string;
  /** Two or three letters for the menu bar. */
  readonly short: string;
}

/** A kind of thing to open, and the programs that can. */
export interface OpeningKind {
  readonly id: string;
  readonly label: string;
  readonly programs: readonly Program[];
  /** The id of the program that opens it. */
  readonly chosen: string;
}

export interface SoftwareUpdate {
  readonly id: string;
  readonly name: string;
  readonly version: string;
}

/** One line about the computer, such as its processor. */
export interface MachineFact {
  readonly label: string;
  readonly value: string;
}

/** Something a program wants done with its own window, such as from the title bar it draws. */
export interface WindowAsk {
  readonly window: number;
  readonly wish: WindowWish;
}

/** A program's own icon in the menu bar. One that has nothing to tell is left out. */
export interface TrayItem {
  readonly id: string;
  /** What it is called: the program, or what it says about itself. */
  readonly label: string;
  readonly picture: string;
  readonly menu: readonly MenuItem[];
  /** It wants to be looked at. */
  readonly attention?: boolean;
  /** Pressing it does something itself; its menu then comes with the other button. */
  readonly activates?: boolean;
}

/** Whether a program may use something of the person's. */
export interface ProgramPermission {
  readonly use: ProgramUse;
  readonly allowed: boolean;
}

/** What one program may do. Only what it has asked for is listed. */
export interface ProgramRule {
  readonly program: Program;
  readonly permissions: readonly ProgramPermission[];
  readonly startsAtSignIn: boolean;
}

export interface VpnConnection {
  readonly id: string;
  readonly name: string;
  readonly state: ConnectionState;
}

/** How a display shows its picture. */
export interface DisplayMode {
  /** Width and height in pixels, as in `2560x1440`. */
  readonly resolution: string;
  /** How large things are drawn: 1 is their own size. */
  readonly scale: number;
  /** In hertz. */
  readonly refreshRate: number;
  readonly rotation: DisplayRotation;
}

export interface DisplaySettings {
  readonly id: string;
  readonly mode: DisplayMode;
  readonly resolutions: readonly string[];
  readonly scales: readonly number[];
  readonly refreshRates: readonly number[];
}

export interface NightColours {
  readonly when: NightColoursWhen;
  /** From 0 to 100. */
  readonly warmth: number;
}

/** Someone who is going to use the computer. */
export interface NewPerson {
  readonly name: string;
  readonly password: string;
}

/** What a program is playing, or has paused. */
export interface NowPlaying {
  readonly title: string;
  readonly artist?: string;
  /** The address of a cover or of the program's own icon. */
  readonly picture?: string;
  readonly playing: boolean;
  /** From 0 to 100; null for something without an end. */
  readonly progress: number | null;
  readonly canPrevious: boolean;
  readonly canNext: boolean;
  /** It can go to another place in it. */
  readonly canSeek: boolean;
  /** The program can be brought to the front. */
  readonly canShow: boolean;
}

/** A part of the screen, in pixels from its top left corner. */
export interface PixelArea {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** What the desktop wants a picture or a recording of. */
export interface CaptureAsk {
  readonly kind: CaptureKind;
  /** The mouse pointer is in it. */
  readonly pointer: boolean;
  /** Null for the whole screen. */
  readonly area: PixelArea | null;
  /** The program window in it, as `ProgramWindow.id`; null for anything else. */
  readonly window: number | null;
}

/** A picture or a recording that has been made. */
export interface Captured {
  readonly id: string;
  /** What to say of it, such as where it is. */
  readonly detail: string;
}

export interface Recording {
  /** In milliseconds, as `Date.now()` gives it. */
  readonly startedAt: number;
}
