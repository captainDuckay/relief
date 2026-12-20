import { drawText, measureText } from '../core/font';
import { FONT_METRICS, PATTERNS } from '../core/constants';
import { Bitmap } from '../core/raster';
import { CARD_TITLE_BAR_HEIGHT as TITLE_H } from './constants';
import { CardFrame } from './models';
import { CardVariant } from './types';

type FramePainter = (b: Bitmap, frame: CardFrame) => void;

const GROUP_RADIUS = 5;
const PANEL_RADIUS = 8;
const OPEN_EDGE_OVERRUN = 12;
const GRIP_MAX_WIDTH = 32;
const GRIP_SIDE_MARGIN = 12;
const TITLE_MIN_X = 24;
const TITLE_PAD_X = 6;
const CLOSE_BOX_X = 5;
const CLOSE_BOX_WIDTH = 14;

const drawGroupFrame: FramePainter = (b, { width, height }) =>
  b.frameRound(0, 0, width, height, GROUP_RADIUS, 1);

const drawModalFrame: FramePainter = (b, { width, height }) => {
  b.frameRect(0, 0, width, height, 1);
  b.frameRect(2, 2, width - 4, height - 4, 2);
};

const drawFilledFrame: FramePainter = (b, frame) => {
  drawGroupFrame(b, frame);
  b.fillPattern(2, 2, frame.width - 4, frame.height - 4, PATTERNS.dust);
};

const drawBottomSheetFrame: FramePainter = (b, { width, height }) => {
  b.frameRound(0, 0, width, height + OPEN_EDGE_OVERRUN, PANEL_RADIUS, 1);
  b.hline(PANEL_RADIUS, 2, width - 2 * PANEL_RADIUS);
  const grip = Math.min(GRIP_MAX_WIDTH, width - 2 * GRIP_SIDE_MARGIN);
  b.fillRound(Math.round((width - grip) / 2), 7, grip, 4, 2);
};

const drawSideSheetFrame: FramePainter = (b, { width, height }) => {
  b.frameRound(0, 0, width + OPEN_EDGE_OVERRUN, height, PANEL_RADIUS, 1);
  b.vline(2, PANEL_RADIUS, height - 2 * PANEL_RADIUS);
};

const drawDrawerFrame: FramePainter = (b, { width, height }) => {
  b.frameRound(-OPEN_EDGE_OVERRUN, 0, width + OPEN_EDGE_OVERRUN, height, PANEL_RADIUS, 1);
  b.vline(width - 3, PANEL_RADIUS, height - 2 * PANEL_RADIUS);
};

const drawWindowFrame: FramePainter = (b, { width: w, height: h, title, closable }) => {
  b.frameRect(0, 0, w - 1, h - 1, 1);
  b.vline(w - 1, 1, h - 1);
  b.hline(1, h - 1, w - 1);
  if (!title) return;
  b.hline(1, TITLE_H - 1, w - 3);
  b.fillPattern(2, 3, w - 5, TITLE_H - 6, PATTERNS.gray);
  const titleWidth = measureText(title);
  const titleX = Math.max(TITLE_MIN_X, Math.floor((w - 1 - titleWidth) / 2));
  b.fillRect(titleX - TITLE_PAD_X, 2, titleWidth + 2 * TITLE_PAD_X, TITLE_H - 4, 0);
  drawText(b, title, titleX, Math.floor((TITLE_H - 1 - FONT_METRICS.ascent) / 2), {
    clipRight: w - TITLE_PAD_X,
  });
  if (closable) {
    b.fillRect(CLOSE_BOX_X, 2, CLOSE_BOX_WIDTH, TITLE_H - 4, 0);
    b.frameRect(CLOSE_BOX_X + 2, 4, 10, 10, 1);
  }
};

const FRAME_PAINTERS: Record<CardVariant, FramePainter> = {
  window: drawWindowFrame,
  outlined: drawGroupFrame,
  elevated: drawGroupFrame,
  filled: drawFilledFrame,
  modal: drawModalFrame,
  sheet: drawBottomSheetFrame,
  'side-sheet': drawSideSheetFrame,
  drawer: drawDrawerFrame,
};

/**
 * A card's frame. A window has a dotted title bar with the title and close
 * box cut into it and a hard one-pixel drop shadow; a sheet, side sheet or
 * drawer is left open on the edge it runs off.
 */
export function drawCardFrame(frame: CardFrame): Bitmap {
  const b = new Bitmap(frame.width, frame.height);
  FRAME_PAINTERS[frame.variant](b, frame);
  return b;
}
