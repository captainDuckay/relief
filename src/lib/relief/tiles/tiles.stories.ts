import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { tileGeometry } from '../core/functions';
import { TileGeometry } from '../core/models';
import { paintTiles, paintTilesDirty, readPaintStyle } from '../core/painter';
import { Bitmap } from '../core/raster';
import { ReliefTiles } from './tiles';

const side = 30;
const icon = () => new Bitmap(side, side).frameRect(8, 3, 14, 12);
const iconWithDot = () => icon().fillRect(14, 26, 2, 2);
const neighbour = () => new Bitmap(side, side).fillRect(0, 0, side, side);

const canvasPair = () => ({
  ink: document.createElement('canvas'),
  shadow: document.createElement('canvas'),
});

const pixelsOf = (canvas: HTMLCanvasElement) =>
  canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;

const differingPixels = (a: HTMLCanvasElement, b: HTMLCanvasElement) => {
  const left = new Uint32Array(pixelsOf(a).buffer);
  const right = new Uint32Array(pixelsOf(b).buffer);
  return left.reduce((count, pixel, i) => count + (pixel === right[i] ? 0 : 1), 0);
};

const meta = preview.meta({
  component: ReliefTiles,
  args: { bitmap: icon() },
  tags: ['!autodocs'],
});

export const TilesRemoved = meta.story({
  play: async ({ canvasElement }) => {
    const { colors, pitch } = readPaintStyle(canvasElement.querySelector('rl-tiles')!);
    const paintFull = (bitmap: Bitmap, geo: TileGeometry) => {
      const pair = canvasPair();
      paintTiles(pair.ink, pair.shadow, bitmap, geo, colors);
      return pair;
    };

    for (const deviceScale of [1, 2, 3]) {
      const geo = tileGeometry(pitch, deviceScale);
      const repainted = paintFull(icon(), geo);
      const cleared = paintFull(iconWithDot(), geo);
      await expect(differingPixels(cleared.shadow, repainted.shadow)).toBeGreaterThan(0);

      paintFull(neighbour(), geo);
      await expect(
        paintTilesDirty(cleared.ink, cleared.shadow, iconWithDot(), icon(), geo, colors),
      ).toBe(true);

      await expect(cleared.shadow.width).toBe(repainted.shadow.width);
      await expect(differingPixels(cleared.shadow, repainted.shadow)).toBe(0);
      await expect(differingPixels(cleared.ink, repainted.ink)).toBe(0);
    }
  },
});
