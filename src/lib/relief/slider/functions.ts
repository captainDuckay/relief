import { FOCUS_MARGIN, FONT_METRICS, PATTERNS } from '../core/constants';
import { dither } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { PixelSize } from '../core/models';
import { Bitmap } from '../core/raster';
import { HANDLE_WIDTH, VALUE_BAND } from './constants';
import { SliderDrawing } from './models';

const HANDLE_HEIGHT = 18;
const ENGAGED_HANDLE_SHRINK = 2;
const HANDLE_GAP = 2;
const TRACK_HEIGHT = 6;
const TRACK_RADIUS = 2;
const TRACK_END_CAP = 3;
/** Pixels past the focus margin at each end, so the handle's focus frame fits. */
const END_CLEARANCE = 1;
const BUBBLE_BODY_HEIGHT = 12;
const BUBBLE_POINT_HEIGHT = 2;
const BUBBLE_PAD = 4;
const BUBBLE_RADIUS = 3;
const SIDE_INSET = FOCUS_MARGIN + END_CLEARANCE;

export const valueRatio = (value: number, min: number, max: number): number => {
  const span = max - min;
  return span <= 0 ? 0 : Math.min(1, Math.max(0, (value - min) / span));
};

export const sliderSize = (length: number): PixelSize => ({
  width: length + HANDLE_WIDTH + 2 * SIDE_INSET,
  height: VALUE_BAND + HANDLE_HEIGHT + 2 * FOCUS_MARGIN,
});

/**
 * Where the native range sits in the drawn slider, as percentages. It covers
 * the handle at both ends of its travel, and its thumb is as wide as the
 * handle, so a press lands on the value drawn there.
 */
export const nativeRangeInsets = (length: number): { readonly side: number; readonly top: number } => {
  const { width, height } = sliderSize(length);
  return { side: (SIDE_INSET / width) * 100, top: (VALUE_BAND / height) * 100 };
};

/**
 * Draws the slider: a standing handle with a clear gap either side, the
 * track solid behind it and dotted ahead, and while engaged a value bubble.
 */
export function drawSlider(slider: SliderDrawing): Bitmap {
  const m = FOCUS_MARGIN;
  const { width, height } = sliderSize(slider.length);
  const b = new Bitmap(width, height);
  const top = VALUE_BAND + m;
  const x0 = SIDE_INSET;
  const hx = x0 + Math.round(slider.ratio * slider.length);
  const trackY = top + (HANDLE_HEIGHT - TRACK_HEIGHT) / 2;
  const end = x0 + slider.length + HANDLE_WIDTH;

  const activeEnd = hx - HANDLE_GAP;
  if (activeEnd > x0) b.fillRound(x0, trackY, activeEnd - x0, TRACK_HEIGHT, TRACK_RADIUS);
  const inactiveStart = hx + HANDLE_WIDTH + HANDLE_GAP;
  if (end > inactiveStart) {
    b.fillPattern(
      inactiveStart,
      trackY + 1,
      end - inactiveStart - 1,
      TRACK_HEIGHT - 2,
      PATTERNS.gray,
    );
    b.fillRound(end - TRACK_END_CAP, trackY + 1, TRACK_END_CAP, TRACK_HEIGHT - 2, 1);
  }
  const engaged = slider.pressed || slider.focusVisible;
  const handleW = engaged ? HANDLE_WIDTH - ENGAGED_HANDLE_SHRINK : HANDLE_WIDTH;
  b.fillRound(hx + (HANDLE_WIDTH - handleW) / 2, top, handleW, HANDLE_HEIGHT, 1);

  if (slider.showValue && (engaged || slider.hovered)) {
    const text = slider.valueText;
    const bubbleW = measureText(text) + 2 * BUBBLE_PAD;
    const handleCentre = hx + HANDLE_WIDTH / 2;
    const bx = Math.max(0, Math.min(width - bubbleW, handleCentre - Math.floor(bubbleW / 2)));
    b.fillRound(bx, 0, bubbleW, BUBBLE_BODY_HEIGHT, BUBBLE_RADIUS);
    b.fillRect(handleCentre - 1, BUBBLE_BODY_HEIGHT, 2, BUBBLE_POINT_HEIGHT);
    drawText(
      b,
      text,
      bx + BUBBLE_PAD,
      Math.floor((BUBBLE_BODY_HEIGHT - FONT_METRICS.ascent) / 2),
      { ink: 0 },
    );
  }
  if (slider.disabled) dither(b, 0, 0, width, height);
  if (slider.focusVisible)
    b.frameRound(hx - 2, top - 2, HANDLE_WIDTH + 4, HANDLE_HEIGHT + 4, 2, 1);
  return b;
}
