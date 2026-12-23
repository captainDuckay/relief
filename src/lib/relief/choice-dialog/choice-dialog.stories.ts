import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
import { ReliefChoiceDialog } from './choice-dialog';
import { DialogChoice } from './models';

const programs: DialogChoice[] = [
  { id: 'writer', label: 'Writer', icon: 'app', picture: PROGRAM_PICTURES.writer },
  { id: 'web', label: 'Web', icon: 'app', picture: PROGRAM_PICTURES.browser },
  { id: 'notes', label: 'Note Pad', icon: 'note' },
];

const meta = preview.meta({
  component: ReliefChoiceDialog,
  parameters: { reliefBare: true },
  args: { open: true, chosen: fn(), cancelled: fn(), title: '', choices: [] },
});

/** Which program opens a file, and whether it always should. */
export const OpenWith = meta.story({
  args: {
    title: 'Open Minutes.odt with',
    choices: programs,
    confirmLabel: 'Open',
    rememberLabel: 'Always for files like this',
  },
});

export const Chooses = meta.story({
  args: OpenWith.input.args,
  play: async ({ canvas, userEvent, args }) => {
    const writer = await canvas.findByRole('radio', { name: 'Writer' });
    await waitFor(() => expect(writer).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Web' })).toBeChecked());
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Always for files like this' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
    await expect(args.chosen).toHaveBeenCalledWith({ choice: programs[1], remember: true });
    await expect(args.cancelled).not.toHaveBeenCalled();
  },
});

/** What another program may see of the screen. */
export const ShareScreen = meta.story({
  args: {
    title: 'Share your screen?',
    message: 'Web wants to show others what is on it.',
    confirmLabel: 'Share',
    choices: [
      { id: 'all', label: 'Whole screen', supporting: '2560 × 1600', icon: 'picture' },
      {
        id: 'w1',
        label: 'Writer',
        supporting: 'Minutes.odt',
        icon: 'app',
        picture: PROGRAM_PICTURES.writer,
      },
    ],
  },
});

export const Cancelled = meta.story({
  args: ShareScreen.input.args,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    await expect(args.cancelled).toHaveBeenCalledOnce();
    await expect(args.chosen).not.toHaveBeenCalled();
  },
});
