import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Bitmap } from '../../../lib/relief';
import { singleLayer } from '../functions';
import { Exhibit } from './exhibit';

const meta = preview.meta({
  component: Exhibit,
  parameters: { reliefBare: true },
  args: {
    heading: 'Disc',
    text: 'A disc of tiles, with nothing to do.',
    uses: ['A full stop', 'A very small sun'],
    hue: 'violet',
    layers: singleLayer(new Bitmap(180, 150).disc(90, 75, 30)),
    label: 'A disc',
    playingChange: fn(),
  },
});

export const Playing = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Pause Disc' }));
    await expect(args.playingChange).toHaveBeenCalledWith(false);
    await expect(canvas.getByRole('button', { name: 'Play Disc' })).toBeInTheDocument();
  },
});

/** A toy that only moves when it is touched has nothing to pause. */
export const Still = meta.story({
  args: { still: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).toBeNull();
  },
});

export const Night = meta.story({ args: { tone: 'night', hue: 'indigo' } });
