import { applicationConfig } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { IDLE_MINUTE_MS } from './idle-watch/constants';
import { signIn } from '../../stories/desktop-steps';
import { Os } from './os';

const meta = preview.meta({
  title: 'Desktop menu bar',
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

/** The clock opens the month and what came, and has a bell while something is new. */
export const Clock = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    const clock = await canvas.findByRole('button', { name: /new notifications/ });
    await userEvent.click(clock);
    await expect(await canvas.findByRole('button', { name: /choose year/ })).toBeInTheDocument();
    await expect(
      canvas.getByRole('button', { name: 'Remove Welcome to Relief' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(clock).not.toHaveAccessibleName(/new notifications/));
  },
});

/** What nobody was to be disturbed with is there to read afterwards. */
export const DoNotDisturb = meta.story({
  play: async (context) => {
    const { canvas, canvasElement, userEvent } = context;
    await signIn(context);
    await userEvent.click(canvas.getByRole('button', { name: 'Control centre' }));
    await userEvent.click(await canvas.findByRole('switch', { name: 'Do not disturb' }));
    await userEvent.keyboard('{Escape}');
    const special = canvas.queryByRole('button', { name: 'Special' });
    await userEvent.click(special ?? canvas.getByRole('button', { name: 'More' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: /Empty Trash/ }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Empty Trash' }));
    const clock = await canvas.findByRole('button', { name: /new notifications/ });
    await expect(canvasElement.querySelector('[rl-notifications] li')).toBeNull();
    await userEvent.click(clock);
    await userEvent.click(await canvas.findByRole('button', { name: 'Remove Trash emptied' }));
    await expect(canvas.queryByRole('button', { name: 'Remove Trash emptied' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(await canvas.findByText('Nothing new.')).toBeInTheDocument();
  },
});

/** What plays is in the control centre, and the keys for music work anywhere. */
export const Music = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await userEvent.click(canvas.getByRole('button', { name: 'Control centre' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Play' }));
    await expect(await canvas.findByRole('button', { name: 'Pause' })).toBeInTheDocument();
    await userEvent.keyboard('{MediaTrackNext}');
    await expect(
      await canvas.findByRole('group', { name: 'One bit per pixel' }),
    ).toBeInTheDocument();
  },
});

/** The layout is in the menu bar, to choose or to step through from the keyboard. */
export const KeyboardLayout = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    await userEvent.keyboard('{Meta>} {/Meta}');
    const layout = await canvas.findByRole('button', { name: 'UK' });
    await userEvent.click(layout);
    await userEvent.click(await canvas.findByRole('menuitem', { name: /English, US/ }));
    await userEvent.click(await canvas.findByRole('button', { name: 'US' }));
    await expect(await canvas.findByRole('menuitem', { name: /Danish/ })).toBeInTheDocument();
  },
});

/** A program's own icon, with a menu that looks like all the others. */
export const ProgramIcon = meta.story({
  play: async (context) => {
    const { canvas, userEvent } = context;
    await signIn(context);
    const music = canvas.getByRole('button', { name: 'Music' });
    await userEvent.click(music);
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Open Music' }));
    await expect(await canvas.findByRole('dialog', { name: 'Music' })).toBeInTheDocument();
    await userEvent.click(music);
    await expect(await canvas.findByRole('menuitem', { name: 'Quit' })).toBeInTheDocument();
  },
});

/** Left alone it locks and goes dark, and no dialog stays above the lock. The first key only turns the screen on. */
export const GoesDark = meta.story({
  decorators: [applicationConfig({ providers: [{ provide: IDLE_MINUTE_MS, useValue: 200 }] })],
  play: async (context) => {
    const { canvas, canvasElement, userEvent } = context;
    await signIn(context);
    await userEvent.keyboard('{Shift>}?{/Shift}');
    await canvas.findByRole('dialog', { name: /[Ss]hortcuts/ });
    const cover = () => canvasElement.querySelector('[data-screen-off]');
    await waitFor(() => expect(cover()).toBeVisible(), { timeout: 8000 });
    await userEvent.keyboard('a');
    await waitFor(() => expect(cover()).toBeNull());
    await expect(canvas.getByRole('dialog', { name: 'Locked. Ada Lovelace' })).toBeVisible();
    await expect(canvasElement.querySelector('dialog[open]')).toBeNull();
    await expect(await canvas.findByLabelText('Password')).toHaveValue('');
  },
});
