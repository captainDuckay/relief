import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefCarousel } from './carousel';

const items = [
  { title: 'Dunes', picture: 'dunes' },
  { title: 'Moonrise', picture: 'moon' },
  { title: 'Tide', picture: 'waves' },
  { title: 'Downtown', picture: 'city' },
  { title: 'The plane', picture: 'grid' },
  { title: 'Bloom', picture: 'bloom' },
] as const;

const meta = preview.meta({
  title: 'Carousel',
  component: ReliefCarousel,
  parameters: { reliefPitch: 3 },
  args: {
    items: [...items],
    label: 'Wallpapers',
    width: 240,
    height: 110,
    autoplay: 0,
    opened: fn(),
  },
});

export const MultiBrowse = meta.story({});
export const Keyboard = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const first = canvas.getByRole('button', { name: /Dunes, 1 of 6/ });
    first.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvas.getByRole('button', { name: /Moonrise/ })).toHaveFocus());
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /Moonrise/ })).toHaveAttribute(
        'aria-current',
        'true',
      ),
    );
    await userEvent.keyboard('{Enter}');
    await expect(args.opened).toHaveBeenCalledWith(expect.objectContaining({ title: 'Moonrise' }));
  },
});
export const Buttons = meta.story({
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /Moonrise/ })).toHaveAttribute(
        'aria-current',
        'true',
      ),
    );
  },
});
export const Drifting = meta.story({ args: { autoplay: 3 } });
