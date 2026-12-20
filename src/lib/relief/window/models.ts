/** A position or a distance on the desktop, in whole tiles. */
export interface TilePoint {
  readonly x: number;
  readonly y: number;
}

/** A window's position and size on the desktop, in tiles. A height of 0 fits the content. */
export interface WindowFrame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** What a window's chrome shows, for drawing it. */
export interface WindowChrome {
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly active: boolean;
  readonly collapsed: boolean;
  readonly closable: boolean;
  readonly zoomable: boolean;
  readonly minimizable: boolean;
  readonly resizable: boolean;
}
