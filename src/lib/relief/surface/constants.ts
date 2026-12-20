/** Named hues of the palette, as OKLCH hue angles. */
export const RELIEF_HUES = {
  violet: 287,
  indigo: 266,
  blue: 245,
  teal: 200,
  green: 152,
  olive: 118,
  amber: 78,
  orange: 50,
  red: 25,
  rose: 355,
} as const;

/** Seconds a spectrum plane takes to walk once around the colour wheel; matches `rl-spectrum` in surface.css. */
export const SPECTRUM_PERIOD_S = 120;

/** OKLCH chroma of the graphite plane: violet, all but drained of colour. */
export const GRAPHITE_CHROMA = 0.012;
