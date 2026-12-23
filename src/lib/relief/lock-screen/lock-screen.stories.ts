import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import {
  SMALL_SCREEN,
  expectOnScreen,
  expectReachable,
  resizeScreen,
} from '../../../stories/small-screen';
import { tileGeometry } from '../core/functions';
import { readPitch } from '../core/painter';
import { LARGEST_CLOCK } from './constants';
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

/** In a small window the clock comes less close; on a smaller one still, the screen scrolls. */
export const SmallScreen = meta.story({
  ...SMALL_SCREEN,
  args: { users: people, chosenUser: 'ada' },
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const field = await canvas.findByLabelText('Password');
    await waitFor(() => expect(field).toHaveFocus());
    const clock = canvasElement.querySelector('.clock')!;
    const unlock = canvas.getByRole('button', { name: 'Unlock' });
    const switchUser = canvas.getByRole('button', { name: 'Switch user' });
    const hint = canvas.getByText('The password is tiles.').parentElement!;

    await step('All of it is on the screen', async () => {
      await expectOnScreen(clock, field, unlock, hint, switchUser);
    });

    await step('A smaller screen scrolls to what has the focus', async () => {
      if (!resizeScreen(560, 400)) return;
      await waitFor(() => expect(field.closest('.viewport')).toHaveAttribute('tabindex', '0'));
      await expectReachable(clock);
      for (const control of [switchUser, unlock, field]) {
        control.focus();
        await expectOnScreen(control);
      }
    });

    await step('With room again, the clock is as close as ever', async () => {
      if (!resizeScreen(1100, 900)) return;
      await waitFor(() =>
        expect(getComputedStyle(clock).getPropertyValue('--rl-pitch')).toBe('16'),
      );
      await expectOnScreen(clock, field, unlock, hint, switchUser);
    });

    await step('The people to choose from fit as well', async () => {
      resizeScreen(1100, 640);
      await userEvent.click(switchUser);
      for (const { name } of people) {
        await expectOnScreen(await canvas.findByRole('button', { name }));
      }
      await expectOnScreen(clock);
    });
  },
});

/** On a dense plane the clock is as much closer as anywhere, measured from the tiles as drawn. */
export const Dense = meta.story({
  parameters: { reliefPitch: 2 },
  play: async ({ canvas, canvasElement }) => {
    const clock = canvasElement.querySelector('.clock')!;
    const tileOf = (element: Element) => tileGeometry(readPitch(element), devicePixelRatio).cssTile;
    await waitFor(() =>
      expect(tileOf(clock)).toBe(tileOf(clock.parentElement!) * LARGEST_CLOCK.clock),
    );
    await expectOnScreen(clock, await canvas.findByLabelText('Password'));
  },
});

/** The computer checks the password, which takes a moment and may not work. */
export const CheckedElsewhere = meta.story({
  args: {
    password: '',
    hint: '',
    verify: fn(async (_user, password: string) => {
      await new Promise((done) => setTimeout(done, 300));
      if (password === 'offline') throw new Error('No answer');
      return password === 'tiles';
    }),
  },
  play: async ({ canvas, userEvent, args }) => {
    const field = await canvas.findByLabelText('Password');
    await userEvent.type(field, 'pixels{Enter}');
    await expect(await canvas.findByRole('button', { name: 'Checking…' })).toBeDisabled();
    await expect(await canvas.findByText('Wrong password.')).toBeInTheDocument();
    await userEvent.type(field, 'offline{Enter}');
    await expect(
      await canvas.findByText('It could not be checked. Try again.'),
    ).toBeInTheDocument();
    await expect(args.unlocked).not.toHaveBeenCalled();
    await userEvent.type(field, 'tiles{Enter}');
    await waitFor(() => expect(args.unlocked).toHaveBeenCalledOnce());
  },
});

export const CapsLock = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByLabelText('Password'), '{CapsLock}t');
    await expect(await canvas.findByText('Caps Lock is on.')).toBeInTheDocument();
  },
});
