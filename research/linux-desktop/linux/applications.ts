/* oxlint-disable */
/** The seam between the desktop and the display server: what runs, and what can be asked of it. */
import { signal } from '@angular/core';

export interface Application {
  readonly id: number;
  readonly title: string;
  /** The size it chose for itself when it opened, in pixels. */
  readonly width: number;
  readonly height: number;
}

export const applications = signal<readonly Application[]>([]);

/** Filled in by the host, which owns the connection to the applications. */
export const server = {
  spawn(_command: string): void {},
  close(_id: number): void {},
  resize(_id: number, _width: number, _height: number): void {},
  focus(_id: number): void {},
};
