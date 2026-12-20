import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefLockScreen } from './lock-screen';

const meta = preview.meta({
  title: 'Lock screen',
  component: ReliefLockScreen,
  parameters: { reliefBare: true },
  args: { user: 'Ada Lovelace', password: 'tiles', hint: 'The password is tiles.', unlocked: fn() },
});

export const Locked = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const field = await canvas.findByLabelText('Password');
    await userEvent.type(field, 'pixels{Enter}');
    await waitFor(() => expect(canvas.getByText('Wrong password.')).toBeInTheDocument());
    await expect(args.unlocked).not.toHaveBeenCalled();
    await userEvent.type(field, 'tiles{Enter}');
    await waitFor(() => expect(args.unlocked).toHaveBeenCalled());
  },
});

const people = [
  { id: 'ada', name: 'Ada Lovelace', password: 'tiles', hint: 'The password is tiles.' },
  { id: 'charles', name: 'Charles Babbage', avatar: 'star' as const, password: 'engine' },
  { id: 'guest', name: 'Guest', avatar: 'sparkle' as const, password: '' },
];

/** Several people: choose one, type their password; Switch user goes back to the list. */
export const Users = meta.story({
  args: { users: people, signedIn: fn() },
  play: async ({ canvas, userEvent, args }) => {
    const group = await canvas.findByRole('group', { name: 'Choose who is signing in' });
    const ada = canvas.getByRole('button', { name: 'Ada Lovelace' });
    await waitFor(() => expect(ada).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Charles Babbage' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(group).not.toBeInTheDocument();
    const field = await canvas.findByLabelText('Password');
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.type(field, 'tiles{Enter}');
    await waitFor(() => expect(canvas.getByText('Wrong password.')).toBeInTheDocument());
    await userEvent.click(canvas.getByRole('button', { name: 'Switch user' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Charles Babbage' })).toHaveFocus(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Ada Lovelace' }));
    await userEvent.type(await canvas.findByLabelText('Password'), 'tiles{Enter}');
    await waitFor(() => expect(args.signedIn).toHaveBeenCalledWith(people[0]));
    await expect(args.unlocked).toHaveBeenCalled();
  },
});

/** Escape on the password goes back to the list of people. */
export const SwitchWithEscape = meta.story({
  args: { users: people, chosenUser: 'guest' },
  play: async ({ canvas, userEvent }) => {
    const field = await canvas.findByLabelText('Password');
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Guest' })).toHaveFocus());
  },
});
