import { bigIcon } from '../core/big-icons';
import { BIG_ICON_SIZE, FONT_METRICS } from '../core/constants';
import { drawText, measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import { SwitcherApp, SwitcherPicture } from './models';

const ICON_MARGIN = 6;
const CELL_SIZE = BIG_ICON_SIZE + 2 * ICON_MARGIN;
const PADDING = 8;
const LABEL_GAP = 5;
const OUTER_RADIUS = 8;
const RIM_GAP = 2;
const INNER_RADIUS = 6;
const CELL_RADIUS = 5;

/** Whether a key press moves the switcher along: Alt with Tab, or with the key above Tab. */
export const isCycleKey = (event: KeyboardEvent): boolean =>
  event.altKey && (event.key === 'Tab' || event.key === '`' || event.code === 'Backquote');

const tiles = (count: number): string => `calc(var(--rl-u) * ${count})`;

/** The programs' own icons, each in its cell of the panel. */
export const switcherPictures = (apps: readonly SwitcherApp[]): SwitcherPicture[] =>
  apps.flatMap(({ picture, icon }, i) =>
    picture
      ? [
          {
            src: picture,
            fallback: bigIcon(icon),
            left: tiles(PADDING + i * CELL_SIZE + ICON_MARGIN),
            top: tiles(PADDING + ICON_MARGIN),
          },
        ]
      : [],
  );

/** The panel: a double rim round the apps' icons, the chosen one ringed and inverted, its name beneath. */
export function drawSwitcher(apps: readonly SwitcherApp[], chosen: number): Bitmap {
  const width = 2 * PADDING + apps.length * CELL_SIZE;
  const height = 2 * PADDING + CELL_SIZE + FONT_METRICS.ascent + 8;
  const bitmap = new Bitmap(width + 1, height + 1);
  bitmap.frameRound(0, 0, width, height, OUTER_RADIUS, 1);
  bitmap.frameRound(RIM_GAP, RIM_GAP, width - 2 * RIM_GAP, height - 2 * RIM_GAP, INNER_RADIUS, 1);
  apps.forEach((app, i) => {
    const x = PADDING + i * CELL_SIZE;
    const isChosen = i === chosen;
    if (isChosen) bitmap.frameRound(x, PADDING, CELL_SIZE, CELL_SIZE, CELL_RADIUS, 1);
    if (!app.picture) {
      bitmap.blit(bigIcon(app.icon, isChosen), x + ICON_MARGIN, PADDING + ICON_MARGIN);
    }
  });
  const label = apps[chosen]?.label ?? '';
  drawText(
    bitmap,
    label,
    Math.floor((width - measureText(label)) / 2),
    PADDING + CELL_SIZE + LABEL_GAP,
  );
  return bitmap;
}
