import { Bitmap } from '../core/raster';

/** A closed shape as a radius for every angle, at most 1. */
type Shape = (theta: number) => number;

const TAU = Math.PI * 2;

/** A regular polygon with softened corners. */
const polygon =
  (sides: number, softness = 0.12): Shape =>
  (theta) => {
    const sector = TAU / sides;
    const fromMiddle = (((theta % sector) + sector) % sector) - sector / 2;
    const sharp = Math.cos(Math.PI / sides) / Math.cos(fromMiddle);
    // Pulling the edges out a little rounds the polygon without losing it.
    return sharp * (1 - softness) + softness;
  };

/** A circle with n soft lobes: a cookie, a flower, a burst. */
const lobes =
  (count: number, depth: number): Shape =>
  (theta) =>
    1 - depth + depth * (0.5 + 0.5 * Math.cos(count * theta));

const OVAL_SQUASH = 0.78;
const oval: Shape = (theta) =>
  OVAL_SQUASH / Math.hypot(Math.cos(theta) * OVAL_SQUASH, Math.sin(theta));

/** The sequence the indicator morphs through, as Material's expressive loader does. */
const SHAPES: readonly Shape[] = [
  lobes(9, 0.24),
  polygon(5, 0.08),
  lobes(4, 0.4),
  oval,
  lobes(8, 0.3),
  polygon(3, 0.16),
  lobes(12, 0.2),
];

/** Ticks spent holding a shape, then morphing to the next. */
const HOLD_TICKS = 6;
const MORPH_TICKS = 8;
const CYCLE_TICKS = HOLD_TICKS + MORPH_TICKS;

/** Radians turned each tick, and again for each morph: it turns all the time, faster while it morphs. */
const SPIN_PER_TICK = 0.11;
const SPIN_PER_MORPH = 0.6;

const MIN_SIZE = 8;
/** A contained shape leaves a rim of disc around it. */
const SHAPE_RADIUS = { free: 0.48, contained: 0.34 } as const;

const easeInOutCubic = (x: number): number =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

/** Where the indicator is at a tick: the shapes it morphs between, how far, and its turn. */
function poseAt(tick: number, still: boolean) {
  const shape = still ? 0 : Math.floor(tick / CYCLE_TICKS) % SHAPES.length;
  const intoCycle = still ? 0 : tick % CYCLE_TICKS;
  const morph = intoCycle < HOLD_TICKS ? 0 : easeInOutCubic((intoCycle - HOLD_TICKS) / MORPH_TICKS);
  const spin =
    (tick * SPIN_PER_TICK +
      Math.floor(tick / CYCLE_TICKS) * SPIN_PER_MORPH +
      morph * SPIN_PER_MORPH) %
    TAU;
  return { from: SHAPES[shape], to: SHAPES[(shape + 1) % SHAPES.length], morph, spin };
}

/**
 * The indicator at a tick, `size` pixels across. Contained, the shape is
 * knocked out of a solid disc; `still` holds the first shape and only turns.
 */
export function loadingBitmap(
  size: number,
  contained: boolean,
  tick: number,
  still: boolean,
): Bitmap {
  const n = Math.max(MIN_SIZE, Math.round(size));
  const b = new Bitmap(n, n);
  const centre = (n - 1) / 2;
  const radius = n * (contained ? SHAPE_RADIUS.contained : SHAPE_RADIUS.free);
  const { from, to, morph, spin } = poseAt(tick, still);
  if (contained) b.disc(centre, centre, n / 2 - 0.5);
  const maxRadiusSq = radius * radius;
  const fill = contained ? 0 : 1;
  const y0 = Math.max(0, Math.floor(centre - radius));
  const y1 = Math.min(n - 1, Math.ceil(centre + radius));
  const x0 = Math.max(0, Math.floor(centre - radius));
  const x1 = Math.min(n - 1, Math.ceil(centre + radius));
  const oneMinusMorph = 1 - morph;
  for (let y = y0; y <= y1; y++) {
    const dy = y - centre;
    const dySq = dy * dy;
    for (let x = x0; x <= x1; x++) {
      const dx = x - centre;
      const distSq = dx * dx + dySq;
      if (distSq > maxRadiusSq) continue;
      const theta = Math.atan2(dy, dx) - spin;
      const reach = morph === 0 ? from(theta) : from(theta) * oneMinusMorph + to(theta) * morph;
      const limit = radius * reach;
      if (distSq <= limit * limit) b.set(x, y, fill);
    }
  }
  return b;
}
