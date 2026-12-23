import { expect, fireEvent, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { signIn, startProgram } from '../../stories/desktop-steps';
import { Os } from './os';

const meta = preview.meta({
  title: 'Desktop questions',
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

/** Allowed only this time, a program asks again the next. */
export const Camera = meta.story({
  play: async (context) => {
    const { canvas, userEvent, step } = context;
    await signIn(context);
    await startProgram(context, 'Web');

    await step('No is no', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Start my camera' }));
      await canvas.findByRole('dialog', { name: 'Let Web use the camera?' });
      await userEvent.click(await canvas.findByRole('button', { name: "Don't Allow" }));
      await expect(canvas.getByText('Three people are waiting.')).toBeInTheDocument();
    });

    await step('Only this time', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Start my camera' }));
      await userEvent.click(await canvas.findByRole('button', { name: 'Only This Time' }));
      await canvas.findByText('They can see you.');
      await userEvent.click(canvas.getByRole('button', { name: 'Stop my camera' }));
    });

    await step('Asked again', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Start my camera' }));
      await canvas.findByRole('button', { name: 'Allow' });
    });
  },
});

export const Print = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await startProgram(context, 'Writer');
    await userEvent.click(canvas.getByRole('button', { name: 'Print' }));
    await canvas.findByRole('dialog', { name: 'Print Minutes' });
    await userEvent.click(await canvas.findByRole('radio', { name: 'Some' }));
    await userEvent.type(canvas.getByLabelText('Which pages'), '1-2');
    await canvas.findByText('2 sheets');
    await userEvent.click(
      within(canvas.getByRole('dialog', { name: 'Print Minutes' })).getByRole('button', {
        name: 'Print',
      }),
    );
    await canvas.findByText(/Minutes, 2 pages/);
  },
});

/** A program that asks for a file gets the desktop's own dialog, with the desktop's own files. */
export const OpenFile = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await startProgram(context, 'Writer');
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
    const dialog = within(await canvas.findByRole('dialog', { name: 'Open' }));
    const file = await dialog.findByRole('option', { name: /Pale planes/ });
    await waitFor(() => expect(file).toBeVisible());
    await expect(dialog.queryByRole('option', { name: /Dunes/ })).toBeNull();
    await userEvent.dblClick(file);
    await canvas.findByRole('dialog', { name: 'Pale planes.txt' });
  },
});

/** Writing over a file is asked about first, and no takes you back to the name. */
export const ReplaceFile = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await startProgram(context, 'Writer');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    const nameField = async () => {
      const field = await canvas.findByLabelText('Save as');
      await waitFor(() => expect(field).toHaveFocus());
      return field;
    };
    const field = await nameField();
    await userEvent.clear(field);
    await userEvent.type(field, 'pale planes.txt{Enter}');
    const asks = within(await canvas.findByRole('dialog', { name: /Replace pale planes.txt/ }));
    await userEvent.click(await asks.findByRole('button', { name: 'Cancel' }));
    await userEvent.type(await nameField(), '{Enter}');
    await userEvent.click(await canvas.findByRole('button', { name: 'Replace' }));
    await canvas.findByRole('dialog', { name: 'pale planes.txt' });
  },
});

/** While others see the screen, Web has an icon in the menu bar: pressed it shows Web, and its menu stops it. */
export const Sharing = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await startProgram(context, 'Web');
    await userEvent.click(canvas.getByRole('button', { name: 'Share my screen' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Share' }));
    const icon = await canvas.findByRole('button', { name: 'Web is sharing Whole screen' });
    await userEvent.click(canvas.getByRole('button', { name: 'Minimize Web' }));
    await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Web' })).toBeNull());
    await userEvent.click(icon);
    await canvas.findByRole('dialog', { name: 'Web' });
    await fireEvent.contextMenu(icon);
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Stop Sharing' }));
    await waitFor(() => expect(icon).not.toBeInTheDocument());
  },
});

/** The network at the café lets nothing through until you have been on its page. */
export const SignInToNetwork = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await userEvent.click(canvas.getByRole('button', { name: 'System Settings' }));
    await userEvent.click(await canvas.findByRole('tab', { name: 'Network' }));
    await userEvent.click(await canvas.findByRole('button', { name: /Corner café/ }));
    await canvas.findByText(/It wants you to sign in first/, {}, { timeout: 4000 });
    const button = canvas.getByRole('button', { name: 'Sign In to Corner café…' });
    await userEvent.click(canvas.getByRole('button', { name: 'Sign In' }));
    await canvas.findByRole('dialog', { name: 'Web' });
    await waitFor(() => expect(button).not.toBeInTheDocument(), { timeout: 4000 });
  },
});

/** A letter that is not saved keeps the computer from stopping by itself. Shortcuts work from a menu's title too. */
export const NotSaved = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await startProgram(context, 'Writer');
    await userEvent.type(canvas.getByRole('textbox', { name: 'Document' }), ' and June');
    await userEvent.click(canvas.getByRole('button', { name: 'Ada' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: /Shut Down/ }));
    await canvas.findByText('Writer: Minutes is not saved.');
    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    canvas.getByRole('button', { name: 'Ada' }).focus();
    await startProgram(context, 'Web');
  },
});

/** The code on the headphones has to be the one on the screen. */
export const Pairing = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await userEvent.click(canvas.getByRole('button', { name: 'System Settings' }));
    await userEvent.click(await canvas.findByRole('tab', { name: 'Bluetooth' }));
    await userEvent.click(await canvas.findByRole('button', { name: /Headphones/ }));
    await canvas.findByRole('dialog', { name: 'Pair Headphones?' }, { timeout: 4000 });
    await userEvent.click(await canvas.findByRole('button', { name: 'Pair' }));
    await canvas.findByRole('button', { name: /Headphones, Connected/ }, { timeout: 4000 });
  },
});

/** A card is in use while Photos shows it, and says so when it can go. */
export const EjectDisk = meta.story({
  play: async (context) => {
    const { canvas, userEvent, step } = context;
    await signIn(context);
    const card = () => canvas.getByRole('button', { name: 'Photo card' });
    const eject = async () => {
      await fireEvent.contextMenu(card());
      await userEvent.click(await canvas.findByRole('menuitem', { name: 'Eject' }));
    };

    await step('In use, it stays', async () => {
      await userEvent.dblClick(card());
      await canvas.findByRole('dialog', { name: 'Photos' });
      await eject();
      await canvas.findByText(/It is in use/);
      await userEvent.click(canvas.getByRole('button', { name: 'Close Photos' }));
    });

    await step('Then it can be taken out', async () => {
      await eject();
      await canvas.findByText(/You can take it out now/, {}, { timeout: 4000 });
      await expect(canvas.queryByRole('button', { name: 'Photo card' })).toBeNull();
    });
  },
});
