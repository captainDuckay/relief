import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { PowerChoice } from './models';
import { ReliefPowerDialog } from './power-dialog';

const choices: PowerChoice[] = [
  { id: 'sleep', label: 'Sleep' },
  { id: 'restart', label: 'Restart' },
  { id: 'off', label: 'Shut down' },
];

const meta = preview.meta({
  component: ReliefPowerDialog,
  decorators: [moduleMetadata({ imports: [ReliefPowerDialog, ReliefButton] })],
  parameters: { reliefBare: true },
  args: { choices, open: true, seconds: 0, chosen: fn() },
});

export const Default = meta.story();

export const Choosing = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Restart' }));
    await expect(args.chosen).toHaveBeenCalledWith(choices[1]);
  },
});

/** Left alone, the last choice happens by itself. */
export const CountingDown = meta.story({
  args: { seconds: 2 },
  play: async ({ canvas, args }) => {
    await expect(await canvas.findByRole('timer')).toHaveTextContent('Shut down in');
    await waitFor(() => expect(args.chosen).toHaveBeenCalledWith(choices[2]), { timeout: 4000 });
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
});

/** A program that is not finished stops the countdown. */
export const Unfinished = meta.story({
  args: {
    seconds: 1,
    blockers: [{ name: 'Writer', reason: 'Minutes is not saved.' }, { name: 'Files' }],
  },
  play: async ({ canvas, args }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Writer and Files');
    await expect(canvas.getByText('Writer: Minutes is not saved.')).toBeInTheDocument();
    await new Promise((done) => setTimeout(done, 1500));
    await expect(args.chosen).not.toHaveBeenCalled();
  },
});
