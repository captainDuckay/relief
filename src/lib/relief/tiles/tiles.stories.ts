import { signal } from '@angular/core';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { framesRequestedAtRest, inkOf, isPainted } from '../../../stories/tiles';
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

const SHADOW_DEVICE_PX = [6, 12, 24];
const BLOCK = { x: 6, y: 6, side: 12 };

/** One soft shadow under the whole shape: the gaps are no darker than the plane at its edge. */
export const OneShadow = meta.story({
  args: { bitmap: new Bitmap(24, 24).fillRect(BLOCK.x, BLOCK.y, BLOCK.side, BLOCK.side) },
  play: async ({ canvasElement, args, step }) => {
    const { colors } = readPaintStyle(canvasElement.querySelector('rl-tiles')!);
    const bitmap = args.bitmap!;

    for (const device of SHADOW_DEVICE_PX) {
      await step(`Tiles of ${device} device pixels`, async () => {
        const geo = tileGeometry(device, 1);
        const { ink, shadow } = canvasPair();
        paintTiles(ink, shadow, bitmap, geo, colors);
        const pixels = pixelsOf(shadow);
        const alphaAt = (x: number, y: number) =>
          pixels[((y + geo.margin) * shadow.width + x + geo.margin) * 4 + 3];

        const middle = (BLOCK.x + BLOCK.side / 2) * device + Math.floor(device / 2);
        const bottom = (BLOCK.y + BLOCK.side) * device;
        const edge = alphaAt(middle, bottom);

        await expect(edge).toBeGreaterThan(0);
        await expect(alphaAt(middle, middle)).toBe(0);
        const gap = alphaAt((BLOCK.x + 6) * device - 1, middle);
        await expect(gap).toBeGreaterThan(0);
        await expect(gap).toBeLessThanOrEqual(edge * 1.25);

        await expect(alphaAt(middle, bottom + Math.floor(device / 2))).toBeLessThan(edge);
        await expect(alphaAt(middle, bottom + Math.ceil(device * 1.5))).toBe(0);
        await expect(alphaAt(middle, BLOCK.y * device - 1)).toBeLessThan(edge / 4);
      });
    }

    await step('Nothing floats at elevation 0, so nothing casts', async () => {
      const { ink, shadow } = canvasPair();
      paintTiles(ink, shadow, bitmap, tileGeometry(12, 1, 0), colors);
      await expect(pixelsOf(shadow).every((channel) => channel === 0)).toBe(true);
    });
  },
});

/** The blur canvas is shared: what an earlier paint left there must not leak in at its edges. */
export const NoStrayShadow = meta.story({
  play: async ({ canvasElement }) => {
    const { colors } = readPaintStyle(canvasElement.querySelector('rl-tiles')!);
    const dot = new Bitmap(side, side).fillRect(14, 14, 1, 1);
    const reachTiles = 2;

    for (const device of [4, ...SHADOW_DEVICE_PX]) {
      const geo = tileGeometry(device, 1);
      const earlier = canvasPair();
      paintTiles(
        earlier.ink,
        earlier.shadow,
        new Bitmap(60, 60).fillRect(0, 0, 60, 60),
        geo,
        colors,
      );
      const { ink, shadow } = canvasPair();
      for (const size of [side, 26, 22, 18]) {
        const bitmap = new Bitmap(size, size);
        bitmap.blit(dot, 0, 0);
        paintTiles(
          earlier.ink,
          earlier.shadow,
          new Bitmap(28, 28).fillRect(0, 0, 28, 28),
          geo,
          colors,
        );
        paintTiles(ink, shadow, bitmap, geo, colors);
        const pixels = pixelsOf(shadow);
        const near = geo.margin + (14 - reachTiles) * device;
        const far = geo.margin + (15 + reachTiles) * device;
        let stray = 0;
        for (let i = 3; i < pixels.length; i += 4) {
          const x = ((i - 3) / 4) % shadow.width;
          const y = Math.floor((i - 3) / 4 / shadow.width);
          if (pixels[i] && (x < near || x >= far || y < near || y >= far)) stray++;
        }
        await expect(stray).toBe(0);
      }
    }
  },
});

const PITCHES = [2, 3, 4, 6];
const DENSITIES = [1, 1.25, 1.5, 2];
const SUPERSAMPLES = [1, 2];

const isSpace = (canvas: HTMLCanvasElement, x: number, y: number, w: number, h: number) =>
  canvas
    .getContext('2d')!
    .getImageData(x, y, w, h)
    .data.every((channel, i) => i % 4 !== 3 || channel === 0);

/** Every tile keeps its space at every pitch, on this screen and at every other density. */
export const SpaceBetweenTiles = meta.story({
  render: () => ({
    props: { bitmap: neighbour(), pitches: PITCHES },
    template: `
      <div class="rl-row">
        @for (pitch of pitches; track pitch) {
          <rl-tiles [bitmap]="bitmap" [style.--rl-pitch]="pitch" />
        }
      </div>`,
  }),
  play: async ({ canvasElement, step }) => {
    const plane = canvasElement.querySelector('.rl-row')!;

    await step('The tiles on this screen', async () => {
      const tiles = [...canvasElement.querySelectorAll('rl-tiles')];
      await expect(tiles).toHaveLength(PITCHES.length);
      for (const el of tiles) {
        const ink = el.querySelector<HTMLCanvasElement>('canvas.ink')!;
        const { pitch } = readPaintStyle(el);
        const { device } = tileGeometry(pitch, devicePixelRatio);
        await waitFor(() => expect(ink.width).toBe(side * device));
        for (let end = device; end <= ink.width; end += device) {
          await expect(isSpace(ink, end - 1, 0, 1, ink.height)).toBe(true);
          await expect(isSpace(ink, 0, end - 1, ink.width, 1)).toBe(true);
        }
      }
    });

    await step('Layout in tiles lands on the tiles at every density', async () => {
      const probe = document.createElement('div');
      probe.className = 'rl-plane';
      probe.style.width = 'calc(var(--rl-u) * 100)';
      plane.append(probe);
      for (const pitch of [...PITCHES, 3.25]) {
        for (const density of [0.5, ...DENSITIES]) {
          for (const supersample of SUPERSAMPLES) {
            probe.style.setProperty('--rl-pitch', `${pitch}`);
            probe.style.setProperty('--rl-dpr', `${density}`);
            probe.style.setProperty('--rl-supersample', `${supersample}`);
            const { cssTile } = tileGeometry(pitch, density, 1, supersample);
            const width = Number.parseFloat(getComputedStyle(probe).width);
            await expect(width).toBeCloseTo(cssTile * 100, 1);
          }
        }
      }
      probe.remove();
    });
  },
});

const changing = signal(new Bitmap(side, side));

export const MovedWithoutAngular = meta.story({
  beforeEach: () => {
    changing.set(new Bitmap(side, side));
  },
  render: () => ({
    props: { changing },
    template: `
      <div class="rl-row">
        <rl-tiles class="moved" [bitmap]="changing()" />
        <rl-tiles class="kept" [bitmap]="changing()" />
      </div>`,
  }),
  play: async ({ canvasElement, step }) => {
    const row = canvasElement.querySelector('.rl-row')!;
    const tiles = row.querySelector('.moved')!;
    const kept = row.querySelector('.kept')!;
    await waitFor(() => expect(kept.getBoundingClientRect().height).toBeGreaterThan(0));
    await expect(isPainted(tiles)).toBe(false);

    tiles.remove();
    changing.set(iconWithDot());

    await step('No frames are requested while they are away', () =>
      waitFor(async () => expect(await framesRequestedAtRest()).toBe(0)),
    );
    await expect(isPainted(kept)).toBe(true);
    await expect(isPainted(tiles)).toBe(false);

    row.prepend(tiles);
    await step('The new bitmap shows when they are back', async () => {
      await waitFor(() => expect(isPainted(tiles)).toBe(true));
      await expect(inkOf(tiles)).toBe(inkOf(kept));
    });
    await expect(await framesRequestedAtRest()).toBe(0);
  },
});
