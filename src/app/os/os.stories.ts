import { expect, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { detectPlatform } from '../../lib/relief/shortcuts/functions';
import { hitAt } from '../../stories/pointer';
import { signIn } from '../../stories/desktop-steps';
import { Os } from './os';

const meta = preview.meta({
  title: 'Desktop',
  component: Os,
  parameters: { reliefBare: true },
  tags: ['!autodocs'],
});

const commandKey = detectPlatform(navigator.platform) === 'mac' ? 'Meta' : 'Control';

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

export const Desktop = meta.story({
  ...ROOMY_SCREEN,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await step('Sign in as Ada', async () => {
      await userEvent.click(await canvas.findByRole('button', { name: 'Ada Lovelace' }));
      await userEvent.type(await canvas.findByLabelText('Password'), 'tiles');
      await userEvent.click(canvas.getByRole('button', { name: 'Unlock' }));
      await waitFor(() => expect(canvas.queryByRole('dialog', { name: /Locked/ })).toBeNull());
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

/** Programs that are not part of the desktop: they draw themselves, and Relief draws what is around them. */
export const Programs = meta.story({
  ...ROOMY_SCREEN,
  play: async (context) => {
    const { canvas, canvasElement, userEvent, step } = context;
    await signIn(context);
    const surface = () => canvasElement.querySelector<HTMLElement>('[data-surface]');

    await step('Applications starts one by its name', async () => {
      await userEvent.keyboard('{Control>} {/Control}');
      const search = await canvas.findByLabelText('Search applications');
      await waitFor(() => expect(search).toHaveFocus());
      await userEvent.type(search, 'internet{Enter}');
      await expect(await canvas.findByRole('dialog', { name: 'Web' })).toHaveClass('flush');
      await waitFor(() => expect(surface()).toHaveFocus());
      await expect(canvas.getByRole('button', { name: 'Web, running' })).toBeInTheDocument();
    });

    await step('Its content fills the frame', async () => {
      const web = canvas.getByRole('dialog', { name: 'Web' }).getBoundingClientRect();
      const inside = surface()!.getBoundingClientRect();
      await expect(web.width - inside.width).toBeLessThan(20);
    });

    await step('What it asks is asked by the desktop', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Share my screen' }));
      await userEvent.click(await canvas.findByRole('button', { name: 'Share' }));
      const alert = await canvas.findByText(/Web is sharing/);
      await expect(alert).toHaveTextContent('The others see Whole screen.');
      await userEvent.click(canvas.getByRole('button', { name: 'Open Web is sharing' }));
      await waitFor(() => expect(canvas.queryByText(/Web is sharing/)).toBeNull());
    });

    await step('It minimizes into the dock and comes back', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Minimize Web' }));
      await waitFor(() => expect(surface()).toBeNull());
      await userEvent.click(canvas.getByRole('button', { name: 'Web, running' }));
      await waitFor(() => expect(surface()).not.toBeNull());
    });

    await step('It takes half of the screen from the keyboard', async () => {
      canvas.getByLabelText('Move Web with the arrow keys').focus();
      await userEvent.keyboard('{Control>}{Alt>}{ArrowRight}{/Alt}{/Control}');
      const desk = canvasElement.querySelector('rl-desktop')!.getBoundingClientRect();
      await waitFor(() =>
        expect(
          canvas.getByRole('dialog', { name: 'Web' }).getBoundingClientRect().left,
        ).toBeGreaterThanOrEqual(desk.left + desk.width / 2),
      );
    });

    await step('Closed, it leaves the dock as it was', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Close Web' }));
      await waitFor(() => expect(surface()).toBeNull());
      await expect(canvas.getByRole('button', { name: 'Web' })).toBeInTheDocument();
    });
  },
});

/** Every part of the computer has a pane, and what needs a password asks for it. */
export const SystemSettings = meta.story({
  ...ROOMY_SCREEN,
  play: async (context) => {
    const { canvas, userEvent, step } = context;
    await signIn(context);
    await userEvent.click(canvas.getByRole('button', { name: 'System Settings' }));
    await canvas.findByRole('tabpanel', { name: 'Network' });

    await step('Joining a network asks for its password', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /Harbour/ }));
      await canvas.findByRole('button', { name: 'Cancel' });
      const password = canvas.getByLabelText('Password');
      await waitFor(() => expect(password).toHaveFocus());
      await userEvent.type(password, 'pixels{Enter}');
      await canvas.findByText('Wrong password. It is tiles.', {}, { timeout: 3000 });
      await userEvent.type(password, 'tiles{Enter}');
      await waitFor(
        () => expect(canvas.getByRole('img', { name: /Harbour/ })).toBeInTheDocument(),
        { timeout: 5000 },
      );
    });

    await step('Every pane opens', async () => {
      for (const tab of canvas.getAllByRole('tab')) {
        await userEvent.click(tab);
        const name = tab.textContent!.trim();
        await expect(await canvas.findByRole('tabpanel', { name })).toBeVisible();
      }
    });
  },
});

/** The keys on the keyboard change the volume, and the desktop says how loud it is now. */
export const VolumeKeys = meta.story({
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole('button', { name: 'Ada Lovelace' });
    await userEvent.keyboard('{AudioVolumeUp}');
    await expect(await canvas.findByText('Volume 65%')).toBeInTheDocument();
    await userEvent.keyboard('{AudioVolumeMute}');
    await expect(await canvas.findByText('Volume 0%')).toBeInTheDocument();
  },
});

export const ShutDown = meta.story({
  ...ROOMY_SCREEN,
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await userEvent.click(canvas.getByRole('button', { name: /^Ada/ }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Shut Down…' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Shut down' }));
    await expect(await canvas.findByRole('button', { name: 'Ada Lovelace' })).toBeInTheDocument();
  },
});
