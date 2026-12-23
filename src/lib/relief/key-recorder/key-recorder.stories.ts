import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefKeyRecorder } from './key-recorder';

const meta = preview.meta({
  component: ReliefKeyRecorder,
  args: { label: 'New Folder', keys: 'ctrl+alt+n', recorded: fn() },
  render: (args) => ({
    props: args,
    template: `<button rl-key-recorder [label]="label" [keys]="keys" [disabled]="!!disabled" (recorded)="recorded($event)"></button>`,
  }),
});

export const Keys = meta.story();

export const NoKeys = meta.story({ args: { keys: '' } });

export const Disabled = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toBeDisabled();
  },
});

/** Pressed, it waits for the next combination. */
export const Waiting = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /Type the keys/ })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
  },
});

export const Recording = meta.story({
  play: async ({ canvas, userEvent, args, step }) => {
    const button = canvas.getByRole('button');

    await step('A letter alone is typing, so it asks for a modifier', async () => {
      await userEvent.click(button);
      await userEvent.keyboard('k');
      await expect(await canvas.findByRole('button', { name: /Hold Ctrl or Alt/ })).toBe(button);
      await expect(args.recorded).not.toHaveBeenCalled();
      await userEvent.keyboard('{Alt>}{Shift>}k{/Shift}{/Alt}');
      await expect(args.recorded).toHaveBeenLastCalledWith('alt+shift+k');
      await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'false'));
    });

    await step('Escape keeps what there was', async () => {
      await userEvent.click(button);
      await userEvent.keyboard('{Escape}');
      await expect(args.recorded).toHaveBeenCalledOnce();
    });

    await step('Backspace clears it', async () => {
      await userEvent.click(button);
      await userEvent.keyboard('{Backspace}');
      await expect(args.recorded).toHaveBeenLastCalledWith('');
    });
  },
});
