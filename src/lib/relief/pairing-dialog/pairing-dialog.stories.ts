import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefPairingDialog } from './pairing-dialog';

const meta = preview.meta({
  component: ReliefPairingDialog,
  parameters: { reliefBare: true },
  args: { open: true, confirmed: fn(), cancelled: fn(), device: 'Headphones', code: '482913' },
});

export const Compare = meta.story();

/** A keyboard shows nothing, so the code is typed on it. */
export const TypeOnDevice = meta.story({
  args: { device: 'Travel keyboard', mode: 'type', code: '0427' },
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Cancel' });
    await expect(canvas.queryByRole('button', { name: 'Pair' })).toBeNull();
  },
});

export const Cancelled = meta.story({
  args: TypeOnDevice.input.args,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    await expect(args.cancelled).toHaveBeenCalledOnce();
  },
});

export const Confirmed = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Pair' }));
    await expect(args.confirmed).toHaveBeenCalledOnce();
    await expect(args.cancelled).not.toHaveBeenCalled();
  },
});
