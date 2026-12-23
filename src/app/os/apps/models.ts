import { BigIconName } from '../../../lib/relief';
import { Program, ProgramWindow } from '../machine/models';
import { AppId, ProgramWindowId, WindowId } from './types';

export interface AppFrame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface AppDefinition {
  readonly id: AppId;
  readonly title: string;
  readonly icon: BigIconName;
  readonly frame: AppFrame;
  readonly minimizable: boolean;
  readonly resizable: boolean;
  readonly zoomable: boolean;
}

export interface DockEntry {
  readonly id: string;
  readonly label: string;
  readonly icon: BigIconName;
  readonly opens?: AppId;
  readonly runs?: readonly AppId[];
  /** The id of the program it starts, for one that is not part of the desktop. */
  readonly program?: string;
}

export interface WindowState {
  readonly order: readonly WindowId[];
  readonly minimized: readonly WindowId[];
}

/** A program's window, and the program it belongs to. */
export interface OpenProgram {
  readonly id: ProgramWindowId;
  readonly window: ProgramWindow;
  readonly program: Program;
}
