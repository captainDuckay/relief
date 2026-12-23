import { expect, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { hitAt } from '../../stories/pointer';
import { DesktopPlay, signIn, startProgram } from '../../stories/desktop-steps';
import { Os } from './os';

const meta = preview.meta({
  title: 'Desktop tools',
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

/** Menus that do not fit in the bar are under More. */
async function choose(
  { canvas, userEvent }: DesktopPlay,
  menu: string,
  item: RegExp,
): Promise<void> {
  const title = canvas.queryByRole('button', { name: menu });
  await userEvent.click(title ?? canvas.getByRole('button', { name: 'More' }));
  await userEvent.click(await canvas.findByRole('menuitem', { name: item }));
}

const boxOf = (element: Element) => element.getBoundingClientRect();
const notes = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>('[rl-notifications]')!;

/** An area is picked, taken, and shown or deleted from the notification. */
export const PictureOfAnArea = meta.story({
  play: async (context) => {
    const { canvas, canvasElement, userEvent } = context;
    await signIn(context);
    await userEvent.keyboard('{Control>}{Shift>}5{/Shift}{/Control}');
    const bar = await canvas.findByRole('group', { name: 'Take a picture of the screen' });
    await waitFor(() =>
      expect(within(bar).getByRole('button', { name: 'Take Picture' })).toHaveFocus(),
    );
    await userEvent.click(within(bar).getByRole('radio', { name: 'Area' }));
    const area = await canvas.findByRole('button', { name: /pixels/ });
    const from = { clientX: 200, clientY: 150 };
    const to = { clientX: 700, clientY: 520 };
    const target = hitAt(from);
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target, coords: from },
      { target, coords: to },
      { keys: '[/MouseLeft]', target, coords: to },
    ]);
    await waitFor(() => expect(Math.abs(boxOf(area).right - to.clientX)).toBeLessThan(4));
    await userEvent.click(within(bar).getByRole('button', { name: 'Take Picture' }));
    await waitFor(() => expect(notes(canvasElement)).toHaveTextContent('Picture taken'));
    await expect(bar).not.toBeInTheDocument();
    await userEvent.click(within(notes(canvasElement)).getByRole('button', { name: 'Show' }));
    await waitFor(() => expect(notes(canvasElement)).toHaveTextContent('Nothing to show'));
    await expect(notes(canvasElement)).not.toHaveTextContent('Picture taken');
  },
});

/** One of the windows is chosen by pointing at it; it comes in front. */
export const PictureOfAWindow = meta.story({
  play: async (context) => {
    const { canvas, canvasElement, userEvent } = context;
    await signIn(context);
    await choose(context, 'Special', /Screenshot/);
    const bar = await canvas.findByRole('group', { name: 'Take a picture of the screen' });
    await userEvent.click(within(bar).getByRole('radio', { name: 'Window' }));
    const finder = boxOf(canvas.getByRole('dialog', { name: 'Relief HD' }));
    const inIt = { clientX: finder.left + 40, clientY: finder.top + 60 };
    const target = hitAt(inIt);
    await userEvent.pointer({ target, coords: inIt });
    await waitFor(() => expect(canvasElement.querySelector('rl-area-frame')).not.toBeNull());
    await userEvent.pointer({ keys: '[MouseLeft]', target, coords: inIt });
    await expect(await within(bar).findByRole('button', { name: 'Relief HD' })).toBeInTheDocument();
    await expect(within(bar).getByRole('button', { name: 'Take Picture' })).toBeEnabled();
  },
});

/** While it records, the menu bar says so and stops it. */
export const Recording = meta.story({
  play: async (context) => {
    const { canvas, canvasElement, userEvent } = context;
    await signIn(context);
    await choose(context, 'Special', /Record the Screen/);
    await userEvent.click(await canvas.findByRole('button', { name: 'Start Recording' }));
    const stop = await canvas.findByRole('button', { name: /Stop 0:0\d/ });
    await waitFor(() => expect(stop).toHaveAccessibleName(/Stop 0:01/), { timeout: 3000 });
    await userEvent.click(stop);
    await waitFor(() => expect(notes(canvasElement)).toHaveTextContent('Recorded'));
    await expect(canvas.queryByRole('button', { name: /Stop 0:/ })).toBeNull();
  },
});

/** A picture that waits can be called off from the menu bar. */
export const CalledOff = meta.story({
  play: async (context) => {
    const { canvas, canvasElement, userEvent } = context;
    await signIn(context);
    await choose(context, 'Special', /Screenshot/);
    await userEvent.click(await canvas.findByRole('button', { name: 'At once' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: /In 3 seconds/ }));
    await userEvent.click(canvas.getByRole('button', { name: 'Take Picture' }));
    await userEvent.click(await canvas.findByRole('button', { name: /Cancel 3/ }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: /Cancel \d/ })).toBeNull());
    await expect(notes(canvasElement)).not.toHaveTextContent('Picture taken');
  },
});

/** A person without another keyboard signs in with the one on the screen. */
export const KeyboardOnTheLockScreen = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Ada Lovelace' }));
    const password = await canvas.findByLabelText('Password');
    await waitFor(() => expect(password).toHaveFocus());
    await userEvent.click(canvas.getByRole('button', { name: 'Show the screen keyboard' }));
    const keyboard = await canvas.findByRole('group', { name: 'Screen keyboard' });
    await userEvent.click(password);
    for (const key of ['t', 'i', 'l', 'e', 's', 's', 'Backspace']) {
      await userEvent.click(await within(keyboard).findByRole('button', { name: key }));
    }
    await expect(password).toHaveValue('tiles');
    await userEvent.click(within(keyboard).getByRole('button', { name: 'Enter' }));
    await waitFor(() => expect(canvas.queryByRole('dialog', { name: /Locked/ })).toBeNull());
  },
});

/** The keyboard goes into an open dialog, which makes everything else deaf. */
export const KeyboardInADialog = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await userEvent.click(await canvas.findByRole('button', { name: 'Show the screen keyboard' }));
    await signIn(context);
    await choose(context, 'Special', /Applications/);
    const field = await canvas.findByLabelText('Search applications');
    await waitFor(() => expect(field).toHaveFocus());
    const dialog = canvas.getByRole('dialog', { name: 'Applications' });
    const keyboard = await within(dialog).findByRole('group', { name: 'Screen keyboard' });
    const key = within(keyboard).getByRole('button', { name: 'm' });
    const { left, top, width, height } = boxOf(key);
    await expect(
      key.contains(hitAt({ clientX: left + width / 2, clientY: top + height / 2 })),
    ).toBe(true);
    await userEvent.click(key);
    await expect(field).toHaveValue('m');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Applications' })).toBeNull());
    await expect(canvas.getByRole('group', { name: 'Screen keyboard' })).toBeVisible();
  },
});

/** Every open window: find one, close one, go to one. */
export const AllWindows = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await startProgram(context, 'Music');
    await userEvent.keyboard('{Control>}{Alt>}{ArrowDown}{/Alt}{/Control}');
    const overview = await canvas.findByRole('dialog', { name: 'All Windows' });
    await waitFor(() => expect(within(overview).getByLabelText('Search windows')).toHaveFocus());
    await userEvent.click(within(overview).getByRole('button', { name: 'Close Calculator' }));
    await waitFor(() =>
      expect(within(overview).queryByRole('button', { name: 'Calculator' })).toBeNull(),
    );
    await userEvent.click(within(overview).getByLabelText('Search windows'));
    await userEvent.keyboard('relief{Enter}');
    await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'All Windows' })).toBeNull());
    await waitFor(() =>
      expect(canvas.getByRole('dialog', { name: 'Relief HD' })).toContainElement(
        document.activeElement as HTMLElement,
      ),
    );
  },
});

/** A program that draws its own title bar is moved, filled and hidden from there. */
export const OwnTitleBar = meta.story({
  play: async (context) => {
    const { canvas, userEvent, step } = context;
    await signIn(context);
    const music = await startProgram(context, 'Music');
    const title = within(music).getByText('Music');
    const before = boxOf(music);

    await step('Dragged', async () => {
      const { left, top } = boxOf(title);
      const from = { clientX: left + 4, clientY: top + 4 };
      const to = { clientX: from.clientX + 120, clientY: from.clientY + 60 };
      await userEvent.pointer({ keys: '[MouseLeft>]', target: title, coords: from });
      await new Promise((resolve) => setTimeout(resolve, 50));
      await userEvent.pointer([
        { target: title, coords: { ...from, clientX: from.clientX + 1 } },
        { target: title, coords: to },
        { keys: '[/MouseLeft]', target: title, coords: to },
      ]);
      await waitFor(() => expect(Math.abs(boxOf(music).left - before.left - 120)).toBeLessThan(4));
      await expect(Math.abs(boxOf(music).top - before.top - 60)).toBeLessThan(4);
    });

    await step('Filled', async () => {
      await userEvent.dblClick(title);
      await waitFor(() => expect(boxOf(music).width).toBeGreaterThan(1500));
      await userEvent.dblClick(title);
      await waitFor(() => expect(boxOf(music).width).toBe(before.width));
    });

    await step('Hidden', async () => {
      await userEvent.click(within(music).getByRole('button', { name: 'Hide' }));
      await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Music' })).toBeNull());
    });
  },
});

/** A program that does not answer: wait for it, or stop it. */
export const NotAnswering = meta.story({
  play: async (context) => {
    const { canvas, userEvent, step } = context;
    await signIn(context);

    const getStuck = async () => {
      const photos = await startProgram(context, 'Photos');
      await userEvent.click(within(photos).getByRole('button', { name: 'Sort them all' }));
      const alert = await canvas.findByRole('dialog', { name: /Photos does not answer/ });
      return { photos, alert };
    };

    await step('Waited for, it stays', async () => {
      const { photos, alert } = await getStuck();
      await userEvent.click(await within(alert).findByRole('button', { name: 'Wait' }));
      await waitFor(() => expect(canvas.queryByRole('dialog', { name: /not answer/ })).toBeNull());
      await expect(photos).toBeInTheDocument();
      await userEvent.click(within(photos).getByRole('button', { name: 'Close Photos' }));
      await waitFor(() => expect(photos).not.toBeInTheDocument());
    });

    await step('Stopped, it is gone', async () => {
      const { photos, alert } = await getStuck();
      await userEvent.click(await within(alert).findByRole('button', { name: 'Stop It' }));
      await waitFor(() => expect(photos).not.toBeInTheDocument());
      await waitFor(() => expect(canvas.queryByRole('dialog', { name: /not answer/ })).toBeNull());
    });
  },
});
