import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
import { ReliefButton } from '../button/button';
import { ReliefAppLauncher } from './app-launcher';
import { LauncherApp } from './models';

const onLaunched = fn();

const apps: LauncherApp[] = [
  {
    id: 'web',
    label: 'Web',
    icon: 'app',
    picture: PROGRAM_PICTURES.browser,
    keywords: ['internet'],
  },
  { id: 'terminal', label: 'Terminal', icon: 'terminal', picture: PROGRAM_PICTURES.terminal },
  {
    id: 'writer',
    label: 'Writer',
    icon: 'app',
    picture: PROGRAM_PICTURES.writer,
    keywords: ['office'],
  },
  { id: 'music', label: 'Music', icon: 'app', picture: PROGRAM_PICTURES.music },
  { id: 'photos', label: 'Photos', icon: 'app', picture: PROGRAM_PICTURES.photos },
  { id: 'files', label: 'Files', icon: 'folder' },
  { id: 'settings', label: 'System Settings', icon: 'settings' },
  { id: 'calculator', label: 'Calculator', icon: 'calculator' },
];

const meta = preview.meta({
  beforeEach: () => {
    onLaunched.mockClear();
  },
  component: ReliefAppLauncher,
  decorators: [moduleMetadata({ imports: [ReliefAppLauncher, ReliefButton] })],
  parameters: { reliefBare: true },
  render: () => ({
    props: { apps, onLaunched, open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button icon="apps" label="Applications" (click)="open = true"></button>
      </div>
      <rl-app-launcher [apps]="apps" [(open)]="open" (launched)="onLaunched($event.id)" />`,
  }),
});

/** Type a few letters and press Enter: the first app found starts. */
export const Search = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Applications' }));
    const field = await canvas.findByLabelText('Search applications');
    await waitFor(() => expect(field).toHaveFocus());
    await expect(canvas.getByRole('group').children).toHaveLength(apps.length);
    await userEvent.type(field, 'inter');
    await expect(canvas.getByRole('group').children).toHaveLength(1);
    await userEvent.keyboard('{Enter}');
    await expect(onLaunched).toHaveBeenCalledWith('web');
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
});

/** The arrow keys go from the field into the grid, through it, and back out at the top. */
export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Applications' }));
    const field = await canvas.findByLabelText('Search applications');
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('button', { name: 'Calculator' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Files' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(field).toHaveFocus();
  },
});

export const NothingFound = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Applications' }));
    const field = await canvas.findByLabelText('Search applications');
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.type(field, 'zebra{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent('Nothing here by that name.');
    await expect(onLaunched).not.toHaveBeenCalled();
  },
});
