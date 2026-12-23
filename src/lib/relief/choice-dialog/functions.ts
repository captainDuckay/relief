import { bigIcon } from '../core/big-icons';
import { BIG_ICON_SIZE, FONT_METRICS } from '../core/constants';
import { quietenText } from '../core/draw';
import { drawText, truncateText } from '../core/font';
import { Bitmap } from '../core/raster';
import { ChoiceRowFace } from './models';

const ROW_HEIGHT = 40;
const ICON_INSET = (ROW_HEIGHT - BIG_ICON_SIZE) / 2;
const TEXT_X = ICON_INSET + BIG_ICON_SIZE + 8;
const TEXT_RIGHT_PADDING = 6;
const LINE_PITCH = 13;
const RADIUS = 5;

/** A choice: its icon, name and what is said about it. Chosen, it is a solid bar with the words cut out. */
export function drawChoiceRow({ width, choice, checked, focusVisible }: ChoiceRowFace): Bitmap {
  const b = new Bitmap(width, ROW_HEIGHT);
  if (checked) b.fillRound(0, 0, width, ROW_HEIGHT, RADIUS);
  if (focusVisible) b.frameRound(1, 1, width - 2, ROW_HEIGHT - 2, RADIUS - 1, 1, checked ? 0 : 1);
  if (!choice.picture) {
    b.blit(bigIcon(choice.icon), ICON_INSET, ICON_INSET, checked ? 'clear' : 'or');
  }
  const ink = checked ? 0 : 1;
  const lines = [choice.label, choice.supporting].filter((line) => !!line) as string[];
  const height = (lines.length - 1) * LINE_PITCH + FONT_METRICS.ascent;
  const top = Math.floor((ROW_HEIGHT - height) / 2);
  const room = width - TEXT_X - TEXT_RIGHT_PADDING;
  lines.forEach((line, i) =>
    drawText(b, truncateText(line, room), TEXT_X, top + i * LINE_PITCH, { ink }),
  );
  if (choice.supporting && !checked) {
    quietenText(b, TEXT_X, top + LINE_PITCH, room);
  }
  return b;
}
