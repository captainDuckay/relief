/** A screen, and where it is among the others, in its own pixels. */
export interface DisplayPlace {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** The screen with the menu bar. */
  readonly primary?: boolean;
}

/** A box on the map, in tiles. */
export interface MapBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** How the map is drawn: how many pixels a tile stands for, and where the first pixel is. */
export interface MapScale {
  readonly pixelsPerTile: number;
  readonly left: number;
  readonly top: number;
}

/** What a display's box looks like. */
export interface DisplayBoxLook {
  readonly selected: boolean;
  readonly focusVisible: boolean;
}
