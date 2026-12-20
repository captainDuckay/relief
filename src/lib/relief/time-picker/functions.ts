import { drawMicro, drawText, measureMicro, measureText, textBitmap } from '../core/font';
import { Bitmap } from '../core/raster';
import { MAX_HOUR, MAX_MINUTE, TIME_FIELDS } from './constants';
import { ClockTime, HandPosition, Placement, TimePickerDrawing } from './models';
import { TimeField } from './types';

const TAU = Math.PI * 2;
const WIDTH = 120;
const HEAD = 30;
const GAP = 8;
const FACE = 56;
const HEIGHT = HEAD + GAP + 2 * FACE;
const CX = WIDTH / 2;
const CY = HEAD + GAP + FACE;
const OUTER_RING = 44;
const INNER_RING = 29;
const RING_SPLIT = (OUTER_RING + INNER_RING) / 2;

const BOX_TOP = 2;
const BOX_WIDTH = 34;
const BOX_HEIGHT = 26;
const BOX_RADIUS = 4;
const COLON = 10;
const BOX_LEFT = Math.round((WIDTH - 2 * BOX_WIDTH - COLON) / 2);
const BOX_X = [BOX_LEFT, BOX_LEFT + BOX_WIDTH + COLON];
const READOUT_SCALE = 2;
const READOUT_GLYPH_HEIGHT = 16;

const MINUTES_PER_HOUR = 60;
const HOURS_ON_FACE = 12;
const MINUTES_PER_FIGURE = 5;
const DISC_RADIUS = { figure: 8.5, inner: 6.5, bead: 3.5, hub: 2.5 } as const;
const FALLBACK_TIME: ClockTime = { hour: 9, minute: 0 };

/** Two digits, zero padded. */
export const pad2 = (n: number): string => `${n}`.padStart(2, '0');

/** Reads HH:MM, clamping each part; anything else reads as nine o'clock. */
export function parseTime(value: string): ClockTime {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return FALLBACK_TIME;
  return { hour: Math.min(MAX_HOUR, +match[1]), minute: Math.min(MAX_MINUTE, +match[2]) };
}

/** Writes HH:MM, wrapping each part round the clock. */
export function formatTime({ hour, minute }: ClockTime): string {
  const wrap = (n: number, period: number) => ((n % period) + period) % period;
  return `${pad2(wrap(hour, MAX_HOUR + 1))}:${pad2(wrap(minute, MAX_MINUTE + 1))}`;
}

/** The time with one field replaced. */
export const withField = (time: ClockTime, field: TimeField, n: number): ClockTime =>
  field === 'hours' ? { ...time, hour: n } : { ...time, minute: n };

export const fieldValue = (time: ClockTime, field: TimeField): number =>
  field === 'hours' ? time.hour : time.minute;

/** Where a value sits on the dial. The afternoon and midnight hours sit on the inner ring. */
export function handFor(field: TimeField, { hour, minute }: ClockTime): HandPosition {
  if (field === 'minutes') return { angle: (minute / MINUTES_PER_HOUR) * TAU, radius: OUTER_RING };
  const inner = hour === 0 || hour > HOURS_ON_FACE;
  return {
    angle: ((hour % HOURS_ON_FACE) / HOURS_ON_FACE) * TAU,
    radius: inner ? INNER_RING : OUTER_RING,
  };
}

/** The time a point on the dial picks, in bitmap pixels, on the ring of the field being set. */
export function timeAtPoint(field: TimeField, x: number, y: number, time: ClockTime): ClockTime {
  const dx = x - CX;
  const dy = y - CY;
  const angle = (Math.atan2(dx, -dy) + TAU) % TAU;
  if (field === 'minutes')
    return { ...time, minute: Math.round(angle / (TAU / MINUTES_PER_HOUR)) % MINUTES_PER_HOUR };
  const index = Math.round(angle / (TAU / HOURS_ON_FACE)) % HOURS_ON_FACE;
  const inner = Math.hypot(dx, dy) < RING_SPLIT;
  const hour = inner
    ? index === 0
      ? 0
      : index + HOURS_ON_FACE
    : index === 0
      ? HOURS_ON_FACE
      : index;
  return { ...time, hour };
}

/** The signed angle from one hand to another the short way round, in radians. */
export function shortestTurn(from: number, to: number): number {
  const turn = (to - from) % TAU;
  if (turn > Math.PI) return turn - TAU;
  if (turn < -Math.PI) return turn + TAU;
  return turn;
}

export const easeInOutQuad = (t: number): number =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export const interpolateHand = (
  from: HandPosition,
  turn: number,
  to: HandPosition,
  t: number,
): HandPosition => ({
  angle: from.angle + turn * t,
  radius: from.radius + (to.radius - from.radius) * t,
});

const placement = (x: number, y: number, w: number, h: number, height: number): Placement => ({
  left: (x / WIDTH) * 100,
  top: (y / height) * 100,
  width: (w / WIDTH) * 100,
  height: (h / height) * 100,
});

/** The picker's bitmap height: the readout alone while typing, else readout and face. */
export const pickerHeight = (entry: boolean): number => (entry ? HEAD : HEIGHT);

/** A readout box's hit area. */
export const boxPlacement = (slot: number, entry: boolean): Placement =>
  placement(BOX_X[slot], BOX_TOP, BOX_WIDTH, BOX_HEIGHT, pickerHeight(entry));

/** The dial's hit area: the full width, from below the readout to the bottom. */
export const dialPlacement = (): Placement => placement(0, HEAD + GAP, WIDTH, 2 * FACE, HEIGHT);

/** The readout: two boxes, the one being set solid. While typing they show the drafts, and a caret in the box being edited. */
function drawReadout(b: Bitmap, d: TimePickerDrawing): void {
  const shown = [pad2(d.time.hour), pad2(d.time.minute)];
  const texts = d.entry ? shown.map((text, i) => (d.editing === i ? d.drafts[i] : text)) : shown;
  TIME_FIELDS.forEach((field, i) => {
    const x = BOX_X[i];
    const digits = textBitmap(texts[i] || ' ').scale(READOUT_SCALE);
    const tx = x + Math.round((BOX_WIDTH - digits.width) / 2);
    const ty = BOX_TOP + Math.round((BOX_HEIGHT - READOUT_GLYPH_HEIGHT) / 2);
    if (field === d.active) {
      b.fillRound(x, BOX_TOP, BOX_WIDTH, BOX_HEIGHT, BOX_RADIUS);
      b.blit(digits, tx, ty, 'clear');
    } else {
      b.frameRound(x, BOX_TOP, BOX_WIDTH, BOX_HEIGHT, BOX_RADIUS);
      b.blit(digits, tx, ty);
    }
    // The caret is XOR, so it shows on the solid box as paper.
    if (d.entry && d.editing === i) {
      const caretX = texts[i] ? tx + digits.width + 2 : x + BOX_WIDTH / 2;
      b.fillRect(caretX, BOX_TOP + 4, 2, BOX_HEIGHT - 8, 'xor');
    }
    if (d.focused === field)
      b.frameRound(x - 2, BOX_TOP - 2, BOX_WIDTH + 4, BOX_HEIGHT + 4, BOX_RADIUS + 2, 1);
  });
  const colonX = BOX_X[0] + BOX_WIDTH + COLON / 2 - 1;
  b.fillRect(colonX, BOX_TOP + 8, 2, 2).fillRect(colonX, BOX_TOP + 15, 2, 2);
}

/** The rim: a dot per minute, heavier on the fives. */
function drawRim(b: Bitmap, focused: boolean): void {
  const r = FACE - 2;
  for (let i = 0; i < MINUTES_PER_HOUR; i++) {
    const a = (i / MINUTES_PER_HOUR) * TAU;
    const x = Math.round(CX + Math.sin(a) * r - 0.5);
    const y = Math.round(CY - Math.cos(a) * r - 0.5);
    if (i % MINUTES_PER_FIGURE === 0) b.fillRect(x, y, 2, 2);
    else b.set(x, y);
  }
  if (focused) b.ring(CX, CY, FACE + 0.5, FACE - 0.5);
}

/** The figures, in ink, on their own layer so the hand can find them. Afternoon hours are in Relief Micro. */
function figures(field: TimeField | null): Bitmap {
  const layer = new Bitmap(WIDTH, HEIGHT);
  const label = (text: string, a: number, r: number, micro: boolean) => {
    const x = CX + Math.sin(a) * r;
    const y = CY - Math.cos(a) * r;
    if (micro) drawMicro(layer, text, Math.round(x - measureMicro(text) / 2), Math.round(y - 2.5));
    else drawText(layer, text, Math.round(x - measureText(text) / 2), Math.round(y - 4));
  };
  for (let i = 0; i < HOURS_ON_FACE; i++) {
    const a = (i / HOURS_ON_FACE) * TAU;
    if (field === 'hours') {
      label(`${i === 0 ? HOURS_ON_FACE : i}`, a, OUTER_RING, false);
      label(i === 0 ? '00' : `${i + HOURS_ON_FACE}`, a, INNER_RING, true);
    } else {
      label(pad2(i * MINUTES_PER_FIGURE), a, OUTER_RING, false);
    }
  }
  return layer;
}

/**
 * The hand, to be laid over the figures with XOR: whatever it covers is
 * knocked out, so a figure under the disc reads in paper and the hand never
 * hides a number it crosses.
 */
function handLayer(hand: HandPosition, figureLayer: Bitmap, between: boolean): Bitmap {
  const hx = CX + Math.sin(hand.angle) * hand.radius;
  const hy = CY - Math.cos(hand.angle) * hand.radius;
  // Between the fives there is no figure to carry, so the disc shrinks to
  // a bead that slips between its neighbours instead of covering them.
  const discRadius = between
    ? DISC_RADIUS.bead
    : hand.radius < RING_SPLIT
      ? DISC_RADIUS.inner
      : DISC_RADIUS.figure;
  const layer = new Bitmap(WIDTH, HEIGHT);
  layer.disc(hx, hy, discRadius);
  const length = Math.hypot(hx - CX, hy - CY);
  // The shaft stops at the disc so the two do not cancel where they meet.
  const reach = Math.max(0, (length - discRadius) / (length || 1));
  const shaft = new Bitmap(WIDTH, HEIGHT).line(
    CX - 0.5,
    CY - 0.5,
    CX + (hx - CX) * reach - 0.5,
    CY + (hy - CY) * reach - 0.5,
  );
  // Where the shaft passes a figure it ducks behind it, with a tile of
  // paper either side: a halo, the way one bit has always layered things.
  const halo = figureLayer.dilate(1);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) if (shaft.get(x, y) && !halo.get(x + 1, y + 1)) layer.set(x, y);
  }
  layer.disc(CX, CY, DISC_RADIUS.hub);
  return layer;
}

export function timePickerBitmap(d: TimePickerDrawing): Bitmap {
  const b = new Bitmap(WIDTH, pickerHeight(d.entry));
  drawReadout(b, d);
  if (d.entry) return b;
  drawRim(b, d.focused === 'dial');
  const figureLayer = figures(d.active);
  const between = d.active === 'minutes' && d.time.minute % MINUTES_PER_FIGURE !== 0;
  b.blit(figureLayer, 0, 0);
  b.blit(handLayer(d.hand, figureLayer, between), 0, 0, 'xor');
  return b;
}
