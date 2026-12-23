import { contentInk, contentWidth, dither, drawContent, focusRing, inkBlit } from '../core/draw';
import { FOCUS_MARGIN, FONT_METRICS, ICON_SIZE } from '../core/constants';
import { drawText, measureText } from '../core/font';
import { wrappedIndex } from '../core/functions';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { MenuItem, MenuLayout, MenuRow, MenuTrigger } from './models';
import { MenuMove, MenuVariant } from './types';

const ROW_H = 16;
const DIVIDER_H = 7;
const PAD_X = 6;
const GUTTER = 14;
const PANEL_PAD_Y = 3;
const SHORTCUT_GAP = 12;
const DEFAULT_MIN_WIDTH = 80;
const TICK = Bitmap.fromRows(['.....##', '....##.', '##.##..', '.###...', '..#....']);

const BAR_TRIGGER_H = 16;
const BAR_TRIGGER_PAD_X = 6;
const BUTTON_TRIGGER_H = 20;
const BUTTON_TRIGGER_PAD_LEFT = 10;
const BUTTON_TRIGGER_PAD_RIGHT = 6;
const BUTTON_TRIGGER_RADIUS = 4;
const CHEVRON_GAP = 4;

const KEY_MOVES = new Map<string, MenuMove>([
  ['ArrowDown', 'next'],
  ['ArrowUp', 'previous'],
  ['Home', 'first'],
  ['End', 'last'],
]);

/** The move a key makes in an open menu, if any. */
export function menuMoveFor(key: string): MenuMove | undefined {
  return KEY_MOVES.get(key);
}

/** Whether an item can be chosen: it is neither a divider nor disabled. */
export function isChoosable(item: MenuItem | undefined): item is MenuItem {
  return !!item && !item.divider && !item.disabled;
}

/** The indexes of the items that can be chosen, in order. */
export function choosableIndexes(items: readonly MenuItem[]): number[] {
  return items.flatMap((item, i) => (isChoosable(item) ? [i] : []));
}

/**
 * The item a move lands on from the active one, wrapping round and skipping
 * dividers and disabled items; -1 when nothing can be chosen. From no
 * active item, next goes to the first and previous to the last.
 */
export function moveMenuIndex(items: readonly MenuItem[], active: number, move: MenuMove): number {
  const choosable = choosableIndexes(items);
  const count = choosable.length;
  if (!count) return -1;
  const at = choosable.indexOf(active);
  const targets: Record<MenuMove, number> = {
    next: wrappedIndex(at, 1, count),
    previous: wrappedIndex(Math.max(at, 0), -1, count),
    first: 0,
    last: count - 1,
  };
  return choosable[targets[move]];
}

/** Which of the panel's item buttons shows an item: dividers have none. */
export function menuButtonIndex(items: readonly MenuItem[], index: number): number {
  return items.slice(0, index).filter((item) => !item.divider).length;
}

/** Where each item of a menu panel sits, and how big the panel is. */
export function menuLayout(items: readonly MenuItem[], minWidth = DEFAULT_MIN_WIDTH): MenuLayout {
  const labelW = Math.max(0, ...items.map((i) => (i.label ? contentWidth(i.label, i.icon) : 0)));
  const shortcutW = Math.max(
    0,
    ...items.map((i) => (i.shortcut ? measureText(i.shortcut) + SHORTCUT_GAP : 0)),
  );
  const width = Math.max(minWidth, GUTTER + labelW + shortcutW + PAD_X * 2);
  const tops: number[] = [];
  let y = PANEL_PAD_Y;
  for (const item of items) {
    tops.push(y);
    y += item.divider ? DIVIDER_H : ROW_H;
  }
  return { width, height: y + PANEL_PAD_Y, tops };
}

/** Each item's box as a percentage of the panel bitmap, for native buttons laid over it. */
export function menuRows(items: readonly MenuItem[], { height, tops }: MenuLayout): MenuRow[] {
  const panelHeight = height + 1;
  return items.map((item, i) => ({
    top: (tops[i] / panelHeight) * 100,
    height: ((item.divider ? DIVIDER_H : ROW_H) / panelHeight) * 100,
  }));
}

/**
 * A menu panel: a framed list with a hard drop shadow one pixel right and
 * below, the active row inverted. Disabled rows are in quiet ink and never invert.
 */
export function drawMenuPanel(
  items: readonly MenuItem[],
  active: number,
  { width, height, tops }: MenuLayout,
): Bitmap {
  const b = new Bitmap(width + 1, height + 1);
  b.frameRect(0, 0, width, height, 1);
  b.vline(width, 1, height);
  b.hline(1, height, width);
  items.forEach((item, i) => {
    const y = tops[i];
    if (item.divider) {
      b.dottedHline(1, y + Math.floor(DIVIDER_H / 2), width - 2);
      return;
    }
    const on = i === active && !item.disabled;
    if (on) b.fillRect(1, y, width - 2, ROW_H);
    const ink = on ? 0 : contentInk(!!item.disabled);
    const capTop = y + Math.floor((ROW_H - FONT_METRICS.ascent) / 2);
    if (item.checked) inkBlit(b, TICK, PAD_X - 1, capTop + 2, ink);
    drawContent(b, { label: item.label ?? '', icon: item.icon, x: GUTTER, capTop, ink });
    if (item.shortcut)
      drawText(b, item.shortcut, width - PAD_X - measureText(item.shortcut), capTop, { ink });
  });
  return b;
}

const MARK_SIZE = 3;

function drawBarTrigger({
  label,
  icon: iconName,
  pictured,
  marked,
  open,
  pressed,
  focusVisible,
  disabled,
}: MenuTrigger): Bitmap {
  const m = FOCUS_MARGIN;
  const w = (pictured ? ICON_SIZE : contentWidth(label, iconName)) + 2 * BAR_TRIGGER_PAD_X;
  const h = BAR_TRIGGER_H;
  const b = new Bitmap(w + 2 * m, h + 2 * m);
  const on = !disabled && (open || pressed);
  if (on) b.fillRect(m, m, w, h);
  if (!pictured) {
    drawContent(b, {
      label,
      icon: iconName,
      x: m + BAR_TRIGGER_PAD_X,
      capTop: m + 4,
      ink: on ? 0 : contentInk(disabled),
    });
  }
  if (marked) {
    const right = pictured ? BAR_TRIGGER_PAD_X - MARK_SIZE - 1 : 0;
    const top = pictured ? Math.floor((h - ICON_SIZE) / 2) : 0;
    b.fillRect(m + w - right - MARK_SIZE, m + top, MARK_SIZE, MARK_SIZE, on ? 0 : 1);
  }
  if (focusVisible) b.frameRect(m - 2, m - 2, w + 4, h + 4, 1);
  return b;
}

function drawButtonTrigger(trigger: MenuTrigger): Bitmap {
  const { label, icon: iconName, open, pressed, focusVisible, disabled } = trigger;
  const m = FOCUS_MARGIN;
  const cw = contentWidth(label, iconName);
  const w = BUTTON_TRIGGER_PAD_LEFT + cw + CHEVRON_GAP + ICON_SIZE + BUTTON_TRIGGER_PAD_RIGHT;
  const h = BUTTON_TRIGGER_H;
  const r = BUTTON_TRIGGER_RADIUS;
  const b = new Bitmap(w + 2 * m, h + 2 * m);
  const on = !disabled && (open || pressed);
  const ink = on ? 0 : contentInk(disabled);
  if (on) b.fillRound(m, m, w, h, r);
  else b.frameRound(m, m, w, h, r, 1);
  if (disabled) dither(b, 0, 0, b.width, b.height);
  drawContent(b, {
    label,
    icon: iconName,
    x: m + BUTTON_TRIGGER_PAD_LEFT,
    capTop: m + 6,
    ink,
  });
  inkBlit(b, icon('chevron-down'), m + BUTTON_TRIGGER_PAD_LEFT + cw + CHEVRON_GAP, m + 4, ink);
  if (focusVisible) focusRing(b, m, m, w, h, r);
  return b;
}

const TRIGGER_PAINTERS: Record<MenuVariant, (trigger: MenuTrigger) => Bitmap> = {
  bar: drawBarTrigger,
  button: drawButtonTrigger,
};

/** A menu's trigger, inverted while its menu is open or it is pressed. */
export function drawMenuTrigger(trigger: MenuTrigger): Bitmap {
  return TRIGGER_PAINTERS[trigger.variant](trigger);
}
