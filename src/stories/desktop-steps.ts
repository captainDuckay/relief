import type { StoryContext } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';

export type DesktopPlay = Pick<StoryContext, 'canvas' | 'userEvent'>;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Signs Ada in. The menu bar makes room for the name a frame later, which moves menus into More. */
export async function signIn({ canvas, userEvent }: DesktopPlay): Promise<void> {
  await userEvent.click(await canvas.findByRole('button', { name: 'Ada Lovelace' }));
  await userEvent.type(await canvas.findByLabelText('Password'), 'tiles{Enter}');
  await waitFor(() => expect(canvas.queryByRole('dialog', { name: /Locked/ })).toBeNull());
  await canvas.findByRole('button', { name: 'Ada' });
  await nextFrame();
  await nextFrame();
}

/** Starts a program from the list of applications and gives back its window. */
export async function startProgram(
  { canvas, userEvent }: DesktopPlay,
  program: string,
): Promise<HTMLElement> {
  await userEvent.keyboard('{Control>} {/Control}');
  const search = await canvas.findByLabelText('Search applications');
  await waitFor(() => expect(search).toHaveFocus());
  await userEvent.type(search, `${program}{Enter}`);
  return canvas.findByRole('dialog', { name: program });
}
