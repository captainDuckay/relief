import { expect, fireEvent, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Bitmap } from '../../../lib/relief';
import { pointOnTiles } from '../../../stories/pointer';
import { singleLayer } from '../functions';
import { Stage } from './stage';

const size = { width: 80, height: 40 };

const meta = preview.meta({
  component: Stage,
  args: {
    layers: singleLayer(new Bitmap(size.width, size.height).disc(40, 20, 12)),
    label: 'A disc',
    framesPerSecond: 20,
    playing: true,
    resized: fn(),
    ticked: fn(),
    stroked: fn(),
  },
  decorators: [
    (story) => {
      const result = story();
      return { ...result, template: `<div style="height: 160px">${result.template ?? ''}</div>` };
    },
  ],
});

export const Playing = meta.story({
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('img', { name: 'A disc' })).toBeInTheDocument();
    await waitFor(() => expect(args.resized).toHaveBeenCalled());
    await waitFor(() => expect(args.ticked).toHaveBeenCalled());
  },
});

export const Paused = meta.story({
  args: { playing: false },
  play: async ({ args }) => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    await expect(args.ticked).not.toHaveBeenCalled();
  },
});

/** A stroke is told in tiles, whatever size they are drawn at. */
export const Stroked = meta.story({
  args: { playing: false },
  play: async ({ args, canvas, canvasElement }) => {
    const stage = canvas.getByRole('img', { name: 'A disc' });
    const at = (x: number, y: number) =>
      pointOnTiles(canvasElement.querySelector('rl-tiles')!, size, { x, y });
    await fireEvent.pointerDown(stage, { button: 0, ...at(4.5, 6.5) });
    await fireEvent.pointerMove(stage, at(10.5, 6.5));
    await fireEvent.pointerUp(stage);
    await fireEvent.pointerMove(stage, at(20.5, 6.5));
    await expect(args.stroked).toHaveBeenCalledTimes(2);
    const [{ from, to, first }] = (args.stroked as ReturnType<typeof fn>).mock.calls[1];
    await expect([Math.floor(from.x), Math.floor(to.x), first]).toEqual([4, 10, false]);
  },
});

/** Sheets laid over each other, each moved by whole tiles. */
export const Layered = meta.story({
  args: {
    playing: false,
    layers: [18, 13, 8].map((radius, i) => ({
      bitmap: new Bitmap(size.width, size.height).disc(40, 20, radius),
      elevation: 2,
      offset: { x: i, y: -i },
    })),
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('rl-tiles')).toHaveLength(3);
  },
});
