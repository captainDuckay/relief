import { textBitmap } from '../core/font';
import { Bitmap } from '../core/raster';
import { keycapWidth, shortcutRowBitmap } from './functions';

const ROW_WIDTH = 40;
const RIGHT_MARGIN = 1;
const LEGEND_TOP = 3;

describe('shortcutRowBitmap', () => {
  it.each(['⌃', '⌥', '⇧', '⌘', '↑', '↓'])('draws %s on its keycap as the font does', (symbol) => {
    const legend = textBitmap(symbol);
    const capWidth = keycapWidth(symbol);
    const legendLeft =
      ROW_WIDTH - RIGHT_MARGIN - capWidth + Math.floor((capWidth - legend.width) / 2);
    const row = shortcutRowBitmap(ROW_WIDTH, '', [symbol]);
    const drawn = new Bitmap(legend.width, legend.height).blit(row, -legendLeft, -LEGEND_TOP);
    expect(drawn.data).toEqual(legend.data);
  });
});
