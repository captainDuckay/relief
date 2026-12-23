import type { StoryContext } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { Os } from './os';

const meta = preview.meta({
  title: 'Desktop input method',
  component: Os,
  parameters: {
    reliefBare: true,
    viewport: {
      options: { laptop: { name: 'Laptop', styles: { width: '1440px', height: '900px' } } },
    },
  },
  globals: { viewport: { value: 'laptop' } },
  tags: ['!autodocs'],
});

async function openNote({
  canvas,
  userEvent,
}: Pick<StoryContext, 'canvas' | 'userEvent'>): Promise<HTMLElement> {
  await userEvent.click(await canvas.findByRole('button', { name: 'Ada Lovelace' }));
  await userEvent.type(await canvas.findByLabelText('Password'), 'tiles{Enter}');
  await waitFor(() => expect(canvas.queryByRole('dialog', { name: /Locked/ })).toBeNull());
  await userEvent.click(await canvas.findByRole('button', { name: 'DA' }));
  await userEvent.click(await canvas.findByRole('menuitem', { name: /Japanese/ }));
  await userEvent.click(await canvas.findByRole('button', { name: 'Note Pad' }));
  const note = await canvas.findByRole('textbox', { name: 'Note' });
  await userEvent.clear(note);
  return note;
}

/** Japanese is typed as it sounds; the words it can be are listed under it. */
export const Japanese = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    const note = await openNote(context);
    await userEvent.type(note, 'nihongo');
    await expect(
      await canvas.findByRole('listbox', { name: 'Suggestions for nihongo' }),
    ).toBeInTheDocument();
    await userEvent.keyboard('1');
    await expect(note).toHaveValue('日本語');
    await userEvent.keyboard('kou');
    await userEvent.keyboard('{PageDown}{ArrowDown}');
    await expect(canvas.getByRole('option', { name: '孝' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(note).toHaveFocus();
  },
});

/** Escape keeps the letters as they were typed. */
export const KeptAsTyped = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    const note = await openNote(context);
    await userEvent.type(note, 'sakura');
    await canvas.findByRole('listbox', { name: 'Suggestions for sakura' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('listbox', { name: /Suggestions/ })).toBeNull());
    await expect(note).toHaveValue('sakura');
  },
});
