import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefPrintDialog } from './print-dialog';

const meta = preview.meta({
  component: ReliefPrintDialog,
  parameters: { reliefBare: true },
  args: {
    open: true,
    printed: fn(),
    cancelled: fn(),
    title: 'Print Minutes',
    pages: 6,
    preferred: 'hall',
    printers: [
      { id: 'hall', name: 'Hallway', status: 'Ready' },
      { id: 'studio', name: 'Studio', status: 'Out of paper' },
    ],
  },
});

export const Default = meta.story();

/** Fewer pages, both sides and another printer: the picture and the count follow. */
export const SomePages = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Hallway' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Studio' }));
    await userEvent.click(canvas.getByRole('button', { name: 'One copy more' }));
    await userEvent.click(canvas.getByRole('radio', { name: 'Some' }));
    const pages = canvas.getByLabelText('Which pages');
    await userEvent.type(pages, '1-3, 9');
    await expect(canvas.getByText('Like 1-3, 5, up to 6.')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Print' })).toBeDisabled();
    await userEvent.clear(pages);
    await userEvent.type(pages, '1-3, 5');
    await userEvent.click(canvas.getByRole('radio', { name: 'Sideways' }));
    await userEvent.click(canvas.getByRole('switch', { name: 'Both sides' }));
    await canvas.findByText('4 sheets');
    await userEvent.click(canvas.getByRole('button', { name: 'Print' }));
    await expect(args.printed).toHaveBeenCalledExactlyOnceWith({
      printer: 'studio',
      copies: 2,
      pages: [1, 2, 3, 5],
      twoSided: true,
      colour: true,
      landscape: true,
      paper: 'A4',
    });
    await expect(args.cancelled).not.toHaveBeenCalled();
  },
});

export const WrongPages = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('radio', { name: 'Some' }));
    await userEvent.type(canvas.getByLabelText('Which pages'), '4-9');
    await userEvent.click(canvas.getByRole('switch', { name: 'Both sides' }));
    await expect(canvas.getByRole('button', { name: 'Print' })).toBeDisabled();
  },
});

export const NoPrinter = meta.story({
  args: { printers: [] },
  play: async ({ canvas, args }) => {
    await expect(await canvas.findByRole('button', { name: 'Print' })).toBeDisabled();
    await expect(canvas.getByText('No printer. Add one in System Settings.')).toBeInTheDocument();
    await expect(args.printed).not.toHaveBeenCalled();
  },
});
