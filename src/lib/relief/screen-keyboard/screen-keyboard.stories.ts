import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefTextField } from '../text-field/text-field';
import { ReliefScreenKeyboard } from './screen-keyboard';

const typed = fn();

const meta = preview.meta({
  beforeEach: () => {
    typed.mockClear();
  },
  component: ReliefScreenKeyboard,
  decorators: [moduleMetadata({ imports: [ReliefScreenKeyboard, ReliefTextField] })],
  parameters: { reliefBare: true },
  args: { layout: 'us', typed, hidden: fn() },
  render: (args) => ({
    props: args,
    template: `
      <div style="box-sizing: border-box; min-height: 100vh; padding: calc(var(--rl-u) * 8); display: flex; flex-direction: column; justify-content: space-between; gap: calc(var(--rl-u) * 8)">
        <rl-text-field label="Name" />
        <rl-screen-keyboard [layout]="layout" (typed)="typed($event)" (hidden)="hidden()" />
      </div>`,
  }),
});

/** Focus stays in the field; Shift counts for one letter. */
export const English = meta.story({
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByLabelText('Name');
    await userEvent.click(field);
    await userEvent.click(await canvas.findByRole('button', { name: 'Shift' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'A' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'd' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Space' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Backspace' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Enter' }));
    await expect(typed.mock.calls.flat()).toEqual(['A', 'd', ' ', 'Backspace', 'Enter']);
    await expect(field).toHaveFocus();
  },
});

export const Danish = meta.story({
  args: { layout: 'dk' },
  play: async ({ canvas, userEvent }) => {
    for (const name of ['æ', 'ø', 'å']) {
      await userEvent.click(await canvas.findByRole('button', { name }));
    }
    await expect(typed.mock.calls.flat()).toEqual(['æ', 'ø', 'å']);
  },
});

/** Shift pressed twice stays until it is pressed again. */
export const ShiftLocked = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Shift' }));
    await userEvent.click(await canvas.findByRole('button', { name: /one letter/ }));
    const locked = await canvas.findByRole('button', { name: /locked/ });
    await expect(locked).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'O' }));
    await userEvent.click(canvas.getByRole('button', { name: 'K' }));
    await expect(typed.mock.calls.flat()).toEqual(['O', 'K']);
  },
});

export const Signs = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Numbers and signs' }));
    await userEvent.click(await canvas.findByRole('button', { name: '7' }));
    await userEvent.click(canvas.getByRole('button', { name: 'More signs' }));
    await userEvent.click(await canvas.findByRole('button', { name: '€' }));
    await expect(typed.mock.calls.flat()).toEqual(['7', '€']);
  },
});

/** Held, an arrow goes on until it is let go, and does not count once more. */
export const Held = meta.story({
  play: async ({ canvas, userEvent }) => {
    const left = await canvas.findByRole('button', { name: 'Left' });
    await userEvent.pointer({ keys: '[MouseLeft>]', target: left });
    await waitFor(() => expect(typed.mock.calls.length).toBeGreaterThan(3));
    await userEvent.pointer({ keys: '[/MouseLeft]', target: left });
    const count = typed.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 200));
    await expect(typed.mock.calls).toHaveLength(count);
  },
});

/** Every key can be reached with Tab and pressed, as a switch does. */
export const WithASwitch = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByLabelText('Name').focus();
    await canvas.findByRole('button', { name: 'q' });
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect(typed).toHaveBeenCalledExactlyOnceWith('w');
  },
});

export const Hidden = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Hide the keyboard' }));
    await expect(args.hidden).toHaveBeenCalledOnce();
  },
});
