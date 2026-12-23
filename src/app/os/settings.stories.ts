import { expect, waitFor, waitForElementToBeRemoved, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { DesktopPlay, signIn } from '../../stories/desktop-steps';
import { Os } from './os';

const meta = preview.meta({
  title: 'Desktop settings',
  component: Os,
  parameters: {
    reliefBare: true,
    viewport: {
      options: { roomy: { name: 'Roomy', styles: { width: '1600px', height: '1200px' } } },
    },
  },
  globals: { viewport: { value: 'roomy' } },
  tags: ['!autodocs'],
});

/** Signs in and opens a pane of the settings. */
async function openPane({ canvas, userEvent }: DesktopPlay, name: string) {
  await signIn({ canvas, userEvent });
  await userEvent.click(canvas.getByRole('button', { name: 'System Settings' }));
  await userEvent.click(await canvas.findByRole('tab', { name }));
  return within(await canvas.findByRole('tabpanel', { name }));
}

/** The fields of a dialog that has come up; they take no keys before it has. */
async function fieldsOf({ canvas }: DesktopPlay, title: string, first: string) {
  const dialog = within(await canvas.findByRole('dialog', { name: title }));
  await dialog.findByRole('button', { name: 'Cancel' }, { timeout: 5000 });
  await waitFor(() => expect(dialog.getByLabelText(first)).toHaveFocus());
  return dialog;
}

/** Gives the computer the password it asks for. */
async function givePassword({ canvas, userEvent }: DesktopPlay, title: string): Promise<void> {
  const asking = await fieldsOf({ canvas, userEvent }, title, 'Password');
  await userEvent.type(asking.getByLabelText('Password'), 'tiles{Enter}');
  await waitFor(() => expect(canvas.queryByRole('dialog', { name: title })).toBeNull(), {
    timeout: 5000,
  });
}

/** More contrast and less motion change the whole desktop at once. */
export const Accessibility = meta.story({
  play: async (context) => {
    const { userEvent, step } = context;
    const pane = await openPane(context, 'Accessibility');
    const root = document.documentElement;

    await step('Less motion', async () => {
      await userEvent.click(pane.getByRole('switch', { name: 'Less motion' }));
      await waitFor(() => expect(root).toHaveAttribute('data-rl-motion', 'less'));
      await userEvent.click(pane.getByRole('switch', { name: 'Less motion' }));
      await waitFor(() => expect(root).not.toHaveAttribute('data-rl-motion', 'less'));
    });

    await step('More contrast', async () => {
      await userEvent.click(pane.getByRole('switch', { name: 'More contrast' }));
      await waitFor(() => expect(root).toHaveAttribute('data-rl-contrast', 'more'));
    });
  },
});

/** A new picture goes back by itself unless somebody says that they can see it. */
export const Displays = meta.story({
  play: async (context) => {
    const { canvas, userEvent, step } = context;
    const pane = await openPane(context, 'Displays');

    await step('Going back', async () => {
      await userEvent.click(pane.getByRole('radio', { name: '150%' }));
      await userEvent.click(await canvas.findByRole('button', { name: 'Go Back' }));
      await waitFor(() => expect(pane.getByRole('radio', { name: '100%' })).toBeChecked());
    });

    await step('Keeping it', async () => {
      await userEvent.click(pane.getByRole('radio', { name: '150%' }));
      await userEvent.click(await canvas.findByRole('button', { name: 'Keep' }));
      await waitFor(() => expect(canvas.queryByRole('button', { name: 'Keep' })).toBeNull());
      await expect(pane.getByRole('radio', { name: '150%' })).toBeChecked();
    });
  },
});

/** The question that goes away by itself. */
export const KeepPicture = meta.story({
  play: async (context) => {
    const pane = await openPane(context, 'Displays');
    await context.userEvent.click(pane.getByRole('radio', { name: 'To the right' }));
    await context.canvas.findByRole('button', { name: 'Keep' });
  },
});

/** A network that hides its name is joined by typing it. */
export const HiddenNetwork = meta.story({
  play: async (context) => {
    const { userEvent, step } = context;
    const pane = await openPane(context, 'Network');

    await step('Join it', async () => {
      await userEvent.click(pane.getByRole('button', { name: 'Join Hidden Network…' }));
      const dialog = await fieldsOf(context, 'Join a hidden network', 'Name');
      await userEvent.type(dialog.getByLabelText('Name'), 'Attic{Enter}');
      await givePassword(context, 'Join Attic?');
      await pane.findByRole('button', { name: 'Leave Attic' }, { timeout: 5000 });
    });

    await step('Switch a VPN on', async () => {
      await userEvent.click(pane.getByRole('switch', { name: 'Work' }));
      await waitFor(() => expect(pane.getByRole('switch', { name: 'Work' })).toBeChecked(), {
        timeout: 5000,
      });
    });
  },
});

export const Users = meta.story({
  play: async (context) => {
    const { canvas, userEvent, step } = context;
    const pane = await openPane(context, 'Users');

    await step('Add Grace', async () => {
      await userEvent.click(pane.getByRole('button', { name: 'Add Person…' }));
      const dialog = await fieldsOf(context, 'Add a person', 'Name');
      await userEvent.type(dialog.getByLabelText('Name'), 'Grace Hopper');
      await userEvent.type(dialog.getByLabelText('Password'), 'cobol');
      const again = dialog.getByLabelText('Password again');
      await userEvent.type(again, 'cobal');
      await dialog.findByText('These are different.');
      await userEvent.clear(again);
      await userEvent.type(again, 'cobol');
      await userEvent.click(dialog.getByRole('button', { name: 'Add' }));
      await givePassword(context, 'Add Grace Hopper?');
      await pane.findByRole('button', { name: 'Remove… Grace Hopper' });
    });

    await step('Remove her', async () => {
      const remove = pane.getByRole('button', { name: 'Remove… Grace Hopper' });
      await userEvent.click(remove);
      const gone = waitForElementToBeRemoved(remove, { timeout: 8000 });
      await givePassword(context, 'Remove Grace Hopper?');
      await gone;
    });

    await step('Starting without a password goes back when it is not allowed', async () => {
      const start = pane.getByRole('switch', { name: 'Start without a password' });
      await userEvent.click(start);
      const asking = await canvas.findByRole('dialog', { name: 'Start without a password?' });
      await userEvent.click(await within(asking).findByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(start).not.toBeChecked());
    });

    await step('Change the password', async () => {
      await userEvent.click(pane.getByRole('button', { name: 'Change Password…' }));
      const dialog = await fieldsOf(context, 'Change your password', 'Password now');
      await userEvent.type(dialog.getByLabelText('Password now'), 'tiles');
      await userEvent.type(dialog.getByLabelText('New password'), 'loom');
      await userEvent.type(dialog.getByLabelText('New password again'), 'loom');
      await userEvent.click(dialog.getByRole('button', { name: 'Change' }));
      await pane.findByText('Your password is changed.');
    });
  },
});

export const AddPerson = meta.story({
  play: async (context) => {
    const pane = await openPane(context, 'Users');
    await context.userEvent.click(pane.getByRole('button', { name: 'Add Person…' }));
    await context.canvas.findByLabelText('Password again');
  },
});

export const ChangePassword = meta.story({
  play: async (context) => {
    const pane = await openPane(context, 'Users');
    await context.userEvent.click(pane.getByRole('button', { name: 'Change Password…' }));
    await fieldsOf(context, 'Change your password', 'Password now');
  },
});

export const Programs = meta.story({
  play: async (context) => {
    const { userEvent, step } = context;
    const pane = await openPane(context, 'Programs');
    const web = within(pane.getByRole('group', { name: 'Web' }));

    await step('Every program says what it may use', async () => {
      await expect(web.getByRole('switch', { name: 'Notifications' })).toBeChecked();
      await userEvent.click(web.getByRole('switch', { name: 'Camera' }));
      await expect(web.getByRole('switch', { name: 'Camera' })).toBeChecked();
    });

    await step('It can start by itself', async () => {
      await userEvent.click(web.getByRole('switch', { name: 'Start when you sign in' }));
      await expect(web.getByRole('switch', { name: 'Start when you sign in' })).toBeChecked();
    });
  },
});

/** Two commands on the same keys say so, and can go back to their own. */
export const SharedKeys = meta.story({
  play: async (context) => {
    const { userEvent } = context;
    const pane = await openPane(context, 'Keyboard');
    await userEvent.click(pane.getByRole('button', { name: /^Lock Screen,/ }));
    await userEvent.keyboard('{Control>}{Alt>}{ArrowUp}{/Alt}{/Control}');
    await pane.findByText('Also Fill the Screen.');
  },
});

/** The changed keys work at once, and the menus say them. */
export const Shortcuts = meta.story({
  play: async (context) => {
    const { canvas, userEvent, step } = context;
    const pane = await openPane(context, 'Keyboard');
    const keysOf = (command: string) =>
      pane.getByRole('button', { name: new RegExp(`^${command}[,.]`) });

    await step('Give Lock Screen the keys of Fill the Screen', async () => {
      await userEvent.click(keysOf('Lock Screen'));
      await userEvent.keyboard('{Control>}{Alt>}{ArrowUp}{/Alt}{/Control}');
      await pane.findByText('Also Fill the Screen.');
      await pane.findByText('Also Lock Screen.');
    });

    await step('Give it keys of its own', async () => {
      await userEvent.click(keysOf('Lock Screen'));
      await userEvent.keyboard('{Control>}{Alt>}l{/Alt}{/Control}');
      await waitFor(() => expect(pane.queryByText(/^Also/)).toBeNull());
    });

    await step('They lock the screen', async () => {
      await userEvent.keyboard('{Control>}{Alt>}l{/Alt}{/Control}');
      await canvas.findByRole('dialog', { name: /Locked/ });
      await userEvent.type(await canvas.findByLabelText('Password'), 'tiles{Enter}');
      await waitFor(() => expect(canvas.queryByRole('dialog', { name: /Locked/ })).toBeNull());
    });

    await step('And go back to the ones it came with', async () => {
      await userEvent.click(pane.getByRole('button', { name: 'Put Back Lock Screen' }));
      await waitFor(() => expect(pane.queryByRole('button', { name: 'Put All Back' })).toBeNull());
    });
  },
});
