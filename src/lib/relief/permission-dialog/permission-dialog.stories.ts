import { expect, fireEvent, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
import { ReliefPermissionDialog } from './permission-dialog';

const meta = preview.meta({
  component: ReliefPermissionDialog,
  parameters: { reliefBare: true },
  args: { open: true, answered: fn(), title: '' },
});

/** The program's own icon says who asks, and the small one what for. */
export const Camera = meta.story({
  args: {
    title: 'Let Web use the camera?',
    message: 'It sees what the camera sees until you close it.',
    detail: 'You can change this in System Settings.',
    icon: 'camera',
    picture: PROGRAM_PICTURES.browser,
  },
});

/** Something that cannot be allowed for a moment only, asked by a program without an icon. */
export const WithoutOnce = meta.story({
  args: {
    title: 'Let Backup start by itself?',
    message: 'It starts every time you sign in.',
    icon: 'power',
    onceLabel: '',
  },
});

export const Allowed = meta.story({
  args: WithoutOnce.input.args,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Allow' }));
    await expect(args.answered).toHaveBeenCalledWith('allow');
  },
});

export const OnlyThisTime = meta.story({
  args: Camera.input.args,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Only This Time' }));
    await expect(args.answered).toHaveBeenCalledExactlyOnceWith('once');
  },
});

/** Leaving is a no: nothing is ever allowed by accident. The browser turns Escape into `cancel`. */
export const LeftWithEscape = meta.story({
  args: Camera.input.args,
  play: async ({ canvas, args }) => {
    await canvas.findByRole('button', { name: "Don't Allow" });
    await fireEvent(canvas.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    await expect(args.answered).toHaveBeenCalledExactlyOnceWith('deny');
  },
});
