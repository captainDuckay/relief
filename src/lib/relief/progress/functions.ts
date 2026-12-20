import { Bitmap } from '../core/raster';

const BAR_HEIGHT = 8;
const BAR_RADIUS = 3;
const BAR_INSET = 2;
const BAND_PERIOD = 8;
const BAND_WIDTH = 4;

const RING_SIZE = 24;
const RING_RADIUS = 9;
const SEGMENTS = 12;
const DOT_RADIUS = { done: 2.3, idle: 0.8, head: 2.6, trail: 2.4 } as const;
const TRAIL_LENGTH = 5;
const TRAIL_FADE = 0.35;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * A linear bar `length` pixels long. A known value fills it from the start;
 * null shows diagonal bands that march along one pixel per tick.
 */
export function linearProgressBitmap(length: number, value: number | null, tick: number): Bitmap {
  const b = new Bitmap(length, BAR_HEIGHT);
  b.frameRound(0, 0, length, BAR_HEIGHT, BAR_RADIUS, 1);
  const innerHeight = BAR_HEIGHT - 2 * BAR_INSET;
  if (value !== null) {
    const fill = Math.round(clamp01(value) * (length - 2 * BAR_INSET));
    if (fill > 0) b.fillRect(BAR_INSET, BAR_INSET, fill, innerHeight);
    return b;
  }
  const phase = tick % BAND_PERIOD;
  for (let y = BAR_INSET; y < BAR_HEIGHT - BAR_INSET; y++) {
    for (let x = BAR_INSET; x < length - BAR_INSET; x++) {
      const band = (((x - y - phase) % BAND_PERIOD) + BAND_PERIOD) % BAND_PERIOD;
      if (band < BAND_WIDTH) b.set(x, y);
    }
  }
  return b;
}

/** How large a ring dot is: filled up to a known value, or trailing the head while unknown. */
function dotRadius(segment: number, value: number | null, head: number): number {
  if (value !== null)
    return segment < Math.round(value * SEGMENTS) ? DOT_RADIUS.done : DOT_RADIUS.idle;
  const age = (head - segment + SEGMENTS) % SEGMENTS;
  if (age === 0) return DOT_RADIUS.head;
  return age < TRAIL_LENGTH ? DOT_RADIUS.trail - age * TRAIL_FADE : DOT_RADIUS.idle;
}

/**
 * A ring of dots from twelve o'clock. A known value swells the dots up to
 * it; null sends a swollen head round one dot per tick, a tail fading behind.
 */
export function circularProgressBitmap(value: number | null, tick: number): Bitmap {
  const b = new Bitmap(RING_SIZE, RING_SIZE);
  const centre = RING_SIZE / 2;
  const head = tick % SEGMENTS;
  for (let i = 0; i < SEGMENTS; i++) {
    const angle = (i / SEGMENTS) * Math.PI * 2 - Math.PI / 2;
    const x = centre + Math.cos(angle) * RING_RADIUS;
    const y = centre + Math.sin(angle) * RING_RADIUS;
    b.disc(Math.round(x * 2) / 2, Math.round(y * 2) / 2, dotRadius(i, value, head));
  }
  return b;
}
