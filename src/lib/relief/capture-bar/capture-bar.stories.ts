import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefCaptureBar } from './capture-bar';
import { DEFAULT_CAPTURE } from './constants';

const windows = [
  { id: 'web', label: 'Web' },
  { id: 'notes', label: 'Note Pad' },
];

const meta = preview.meta({
  component: ReliefCaptureBar,
  parameters: { reliefBare: true },
  args: { options: DEFAULT_CAPTURE, windows, captured: fn(), closed: fn() },
  render: (args) => ({
    props: args,
    template: `
      <div style="box-sizing: border-box; height: 100vh; padding: calc(var(--rl-u) * 8); display: flex; align-items: flex-end">
        <rl-capture-bar style="width: calc(var(--rl-u) * 290)" [(options)]="options" [windows]="windows" (captured)="captured($event)" (closed)="closed()" />
      </div>`,
  }),
});

/** The whole screen, at once. */
export const Picture = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Take Picture' }));
    await expect(args.captured).toHaveBeenCalledWith(DEFAULT_CAPTURE);
  },
});

/** A window has to be chosen first. */
export const OneWindow = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Window' }));
    const take = canvas.getByRole('button', { name: 'Take Picture' });
    await expect(take).toBeDisabled();
    await userEvent.click(await canvas.findByRole('button', { name: 'Which window' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: /Note Pad/ }));
    await waitFor(() => expect(take).toBeEnabled());
    await userEvent.click(take);
    await expect(args.captured).toHaveBeenCalledWith({
      ...DEFAULT_CAPTURE,
      subject: 'window',
      window: 'notes',
    });
  },
});

/** A recording that waits a little and shows the pointer. */
export const Recording = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Recording' }));
    await userEvent.click(canvas.getByRole('button', { name: 'At once' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: /In 3 seconds/ }));
    await userEvent.click(canvas.getByRole('switch', { name: 'Show the pointer' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Start Recording' }));
    await expect(args.captured).toHaveBeenCalledWith({
      ...DEFAULT_CAPTURE,
      kind: 'recording',
      delay: 3,
      pointer: true,
    });
  },
});

export const Left = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    canvas.getByRole('radio', { name: 'Screen' }).focus();
    await userEvent.keyboard('{Escape}');
    await expect(args.closed).toHaveBeenCalledOnce();
    await expect(args.captured).not.toHaveBeenCalled();
  },
});

export const NoWindows = meta.story({
  args: { options: { ...DEFAULT_CAPTURE, subject: 'window' }, windows: [] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Which window' }));
    await expect(await canvas.findByRole('menuitem', { name: /No windows/ })).toBeVisible();
  },
});
