import { bigIconMask } from '../core/big-icons';
import { BIG_ICON_SIZE, FONT_METRICS, ICON_SIZE } from '../core/constants';
import { drawText, measureText } from '../core/font';
import { wrappedIndex } from '../core/functions';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { GHOST_OFFSET_TILES, HIGHLIGHT_OUTSET_TILES } from './constants';
import { DragBox, DragItem, DragPoint, TargetBox } from './models';

const GHOST_PAD = 4;
const GHOST_RADIUS = 4;
const LABEL_GAP = 3;
const HIGHLIGHT_RADIUS = 5;
const HIGHLIGHT_THICKNESS = 2;

export const containsPoint = (box: DragBox, { x, y }: DragPoint): boolean =>
  x >= box.left && x < box.left + box.width && y >= box.top && y < box.top + box.height;

const area = ({ width, height }: DragBox): number => width * height;

/**
 * The target under a point. Where targets nest, the innermost (smallest)
 * one wins, so a folder inside a window takes the drop before the window.
 */
export function hitTest(point: DragPoint, targets: readonly TargetBox[]): string | null {
  const under = targets.filter((t) => containsPoint(t.box, point));
  if (!under.length) return null;
  return under.reduce((best, t) => (area(t.box) < area(best.box) ? t : best)).id;
}

export const beyondThreshold = (from: DragPoint, to: DragPoint, threshold: number): boolean =>
  Math.hypot(to.x - from.x, to.y - from.y) >= threshold;

/** The id after `current` in `ids`, wrapping round; the first (or last) when `current` is absent. */
export function cycle(ids: readonly string[], current: string | null, step: 1 | -1): string | null {
  if (!ids.length) return null;
  const at = current === null ? -1 : ids.indexOf(current);
  if (at < 0) return step > 0 ? ids[0] : ids[ids.length - 1];
  return ids[wrappedIndex(at, step, ids.length)];
}

const snap = (px: number, tile: number): number => Math.round(px / tile) * tile;

/** A box snapped to whole tiles, standing out by the highlight's outset. */
export function highlightBox(box: DragBox, tile: number): DragBox {
  const out = HIGHLIGHT_OUTSET_TILES * tile;
  const left = snap(box.left - out, tile);
  const top = snap(box.top - out, tile);
  return {
    left,
    top,
    width: snap(box.left + box.width + out, tile) - left,
    height: snap(box.top + box.height + out, tile) - top,
  };
}

/**
 * Where the ghost goes, snapped to tiles: beside the pointer while dragging
 * with a pointer, and over the lower right of the chosen target from the
 * keyboard.
 */
export function ghostPoint(point: DragPoint, target: DragBox | null, tile: number): DragPoint {
  const offset = GHOST_OFFSET_TILES * tile;
  if (target) {
    return {
      x: snap(target.left + target.width / 2, tile),
      y: snap(target.top + target.height / 2, tile),
    };
  }
  return { x: snap(point.x + offset, tile), y: snap(point.y + offset, tile) };
}

/** The drop highlight: a rounded frame two pixels thick. */
export function highlightBitmap(width: number, height: number): Bitmap {
  const b = new Bitmap(width, height);
  b.frameRound(0, 0, width, height, HIGHLIGHT_RADIUS, HIGHLIGHT_THICKNESS);
  return b;
}

/** The outline of a silhouette on alternate pixels: how a dragged icon has always looked. */
function dottedOutline(mask: Bitmap): Bitmap {
  const out = new Bitmap(mask.width, mask.height);
  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      const edge =
        mask.get(x, y) &&
        (!mask.get(x - 1, y) || !mask.get(x + 1, y) || !mask.get(x, y - 1) || !mask.get(x, y + 1));
      if (edge && (x + y) % 2 === 0) out.set(x, y);
    }
  }
  return out;
}

/**
 * The ghost that follows a drag. A big icon is drawn as its dotted outline
 * with the label beneath; anything else is its icon and label in a dotted
 * rounded frame.
 */
export function ghostBitmap(item: DragItem): Bitmap {
  const labelW = measureText(item.label);
  if (item.bigIcon) {
    const width = Math.max(BIG_ICON_SIZE, labelW);
    const b = new Bitmap(width, BIG_ICON_SIZE + LABEL_GAP + FONT_METRICS.glyphHeight);
    b.blit(dottedOutline(bigIconMask(item.bigIcon)), Math.floor((width - BIG_ICON_SIZE) / 2), 0);
    drawText(b, item.label, Math.floor((width - labelW) / 2), BIG_ICON_SIZE + LABEL_GAP);
    return b;
  }
  const iconW = item.icon ? ICON_SIZE + LABEL_GAP : 0;
  const width = GHOST_PAD * 2 + iconW + labelW;
  const height = GHOST_PAD * 2 + ICON_SIZE;
  const b = dottedOutline(new Bitmap(width, height).fillRound(0, 0, width, height, GHOST_RADIUS));
  if (item.icon) b.blit(icon(item.icon), GHOST_PAD, GHOST_PAD);
  drawText(b, item.label, GHOST_PAD + iconW, GHOST_PAD + (ICON_SIZE - FONT_METRICS.ascent) / 2);
  return b;
}

export const pickedUpMessage = (item: DragItem, targets: number): string =>
  targets
    ? `Picked up ${item.label}. ${targets} ${targets === 1 ? 'place' : 'places'} to drop it. Arrow keys choose, Space drops, Escape cancels.`
    : `Picked up ${item.label}. There is nowhere to drop it. Escape cancels.`;

export const overMessage = (label: string): string => `Over ${label}.`;

export const droppedMessage = (item: DragItem, label: string): string =>
  `Dropped ${item.label} on ${label}.`;

export const cancelledMessage = (item: DragItem): string =>
  `Put ${item.label} back where it was.`;
