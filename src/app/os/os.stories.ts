import { expect, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { detectPlatform } from '../../lib/relief/shortcuts/functions';
import { hitAt } from '../../stories/pointer';
import { Os } from './os';

const meta = preview.meta({
  title: 'Desktop',
  component: Os,
  parameters: { reliefBare: true },
  tags: ['!autodocs'],
});

const commandKey = detectPlatform(navigator.platform) === 'mac' ? 'Meta' : 'Control';

const LOCK_KEYS =
  commandKey === 'Meta' ? '{Control>}{Meta>}q{/Meta}{/Control}' : '{Control>}q{/Control}';

function centreOf(element: Element) {
  const box = element.getBoundingClientRect();
  return {
    clientX: box.left + box.width / 2,
    clientY: box.top + box.height / 2,
  };
}

/** The boxes between something that floats and the desktop that would hide the windows behind them. */
function paintedAround(floating: Element): Element[] {
  const painted: Element[] = [];
  for (let box = floating.parentElement!; !box.matches('rl-desktop'); box = box.parentElement!) {
    const { backgroundColor, backgroundImage } = getComputedStyle(box);
    if (backgroundImage !== 'none' || backgroundColor !== 'rgba(0, 0, 0, 0)') painted.push(box);
  }
  return painted;
}

/** Room for every window beside the dock, also on a screen with one device pixel per CSS pixel. */
const ROOMY_SCREEN = {
  globals: { viewport: { value: 'roomy' } },
  parameters: {
    viewport: {
      options: { roomy: { name: 'Roomy', styles: { width: '1600px', height: '1200px' } } },
    },
  },
};

type PlayContext = Parameters<NonNullable<typeof meta.input.play>>[0];

async function signIn({ canvas, userEvent }: Pick<PlayContext, 'canvas' | 'userEvent'>) {
  await userEvent.click(await canvas.findByRole('button', { name: 'Ada Lovelace' }));
  await userEvent.type(await canvas.findByLabelText('Password'), 'tiles');
  await userEvent.click(canvas.getByRole('button', { name: 'Unlock' }));
  await waitFor(() => expect(canvas.queryByRole('dialog', { name: /Locked/ })).toBeNull());
}

export const Desktop = meta.story({
  ...ROOMY_SCREEN,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await step('Sign in as Ada', async () => {
      await signIn({ canvas, userEvent });
      await expect(canvas.getByRole('dialog', { name: 'Relief HD' })).toBeInTheDocument();
    });

    await step('Windows show right up to the dock and the notifications', async () => {
      const dock = canvas.getByRole('toolbar', { name: 'Dock' });
      const notifications = canvasElement.querySelector('[rl-notifications]')!;
      for (const floating of [dock, notifications]) {
        await expect(paintedAround(floating)).toEqual([]);
      }
    });

    await step('Calculator keys sit under the pointer', async () => {
      const calc = canvas.getByRole('dialog', { name: 'Calculator' });
      const key = (label: string) =>
        [...calc.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)!;
      await userEvent.click(calc);
      for (const label of ['7', 'x', '6', '=']) {
        const button = key(label);
        await expect(button.contains(hitAt(centreOf(button)))).toBe(true);
        await userEvent.click(button);
      }
      await waitFor(() => expect(calc).toHaveTextContent('42'));
    });

    await step('Opening a text file from Relief HD into Note Pad', async () => {
      const finder = canvas.getByRole('dialog', { name: 'Relief HD' });
      const up = within(finder).getByRole('button', {
        name: 'Up to Relief HD',
      });
      await userEvent.click(up);
      const folder = await within(finder).findByRole('option', {
        name: /Documents/,
      });
      await expect(folder.contains(hitAt(centreOf(folder)))).toBe(true);
      await userEvent.dblClick(folder);
      const file = await within(finder).findByRole('option', {
        name: /Pale planes/,
      });
      file.scrollIntoView({ block: 'nearest' });
      await expect(file.contains(hitAt(centreOf(file)))).toBe(true);
      await userEvent.dblClick(file);
      const notePad = await canvas.findByRole('dialog', { name: 'Note Pad' });
      await waitFor(() => expect(notePad).toHaveTextContent('Pale planes.txt'));
    });

    await step('Save As writes the note through the save dialog', async () => {
      await userEvent.click(canvas.getByRole('textbox', { name: 'Note' }));
      await userEvent.keyboard(`{${commandKey}>}{Shift>}s{/Shift}{/${commandKey}}`);
      await canvas.findByRole('dialog', { name: 'Save As' });
      const name = await canvas.findByLabelText('Save as');
      await waitFor(() => expect(name).toHaveFocus());
      await userEvent.clear(name);
      await userEvent.type(name, 'Copy of planes.txt{Enter}');
      await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Save As' })).toBeNull());
      await waitFor(() =>
        expect(canvasElement.querySelector('[rl-notifications]')).toHaveTextContent('Saved'),
      );
      await waitFor(() =>
        expect(canvas.getByRole('dialog', { name: 'Note Pad' })).toHaveTextContent(
          'Copy of planes.txt',
        ),
      );
    });

    await step('Shortcut help opens with ?', async () => {
      await userEvent.click(canvas.getByRole('dialog', { name: 'Calculator' }));
      await userEvent.keyboard('?');
      await expect(
        await canvas.findByRole('dialog', { name: /Keyboard shortcuts/i }),
      ).toBeVisible();
      await userEvent.keyboard('{Escape}');
    });
  },
});

/** A dialog lies above everything on the page, so one left open would cover the lock screen. */
export const LockedWithADialogOpen = meta.story({
  ...ROOMY_SCREEN,
  play: async ({ canvas, userEvent }) => {
    await signIn({ canvas, userEvent });
    await userEvent.keyboard(`{${commandKey}>}o{/${commandKey}}`);
    const dialog = await canvas.findByRole<HTMLDialogElement>('dialog', { name: 'Open' });
    await userEvent.keyboard(LOCK_KEYS);
    await expect(await canvas.findByRole('dialog', { name: /Locked/ })).toBeVisible();
    await waitFor(() => expect(dialog.open).toBe(false));
  },
});
