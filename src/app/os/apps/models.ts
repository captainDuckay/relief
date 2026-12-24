import { BigIconName } from '../../../lib/relief';
import { AppId } from './types';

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
}

export interface WindowState {
  readonly order: readonly AppId[];
  readonly minimized: readonly AppId[];
}
