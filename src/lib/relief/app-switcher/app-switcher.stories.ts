import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
import { ReliefText } from '../text/text';
import { ReliefAppSwitcher } from './app-switcher';

const onChosen = fn();

const meta = preview.meta({
  beforeEach: () => {
    onChosen.mockClear();
  },
  title: 'App switcher',
  component: ReliefAppSwitcher,
  decorators: [moduleMetadata({ imports: [ReliefAppSwitcher, ReliefText] })],
  render: () => ({
    props: {
      onChosen,
      apps: [
        { id: 'hd', label: 'Relief HD', icon: 'disk' },
        { id: 'notes', label: 'Note Pad', icon: 'text' },
        { id: 'calc', label: 'Calculator', icon: 'calculator' },
      ],
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 10); min-height: calc(var(--rl-u) * 100)">
        <rl-text text="Hold Alt and press the key above Tab to switch apps." />
        <rl-app-switcher [apps]="apps" (chosen)="onChosen($event.id)" />
      </div>`,
  }),
});

/** Programs keep their own icons; only the ring says which one is chosen. */
export const Programs = meta.story({
  render: () => ({
    props: {
      apps: [
        { id: 'hd', label: 'Relief HD', icon: 'disk' },
        { id: 'web', label: 'Web', icon: 'app', picture: PROGRAM_PICTURES.browser },
        { id: 'terminal', label: 'Terminal', icon: 'terminal', picture: PROGRAM_PICTURES.terminal },
      ],
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 10); min-height: calc(var(--rl-u) * 100)">
        <rl-text text="Hold Alt and press the key above Tab to switch apps." />
        <rl-app-switcher [apps]="apps" />
      </div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard('{Alt>}`');
    const panel = await canvas.findByRole('dialog', { name: 'Switch apps' });
    await expect(panel).toHaveTextContent('Web');
    await expect(panel.querySelectorAll('img')).toHaveLength(2);
  },
});

export const Switching = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard('{Alt>}`');
    await waitFor(() =>
      expect(canvas.getByRole('dialog', { name: 'Switch apps' })).toHaveTextContent('Note Pad'),
    );
    await userEvent.keyboard('`');
    await waitFor(() =>
      expect(canvas.getByRole('dialog', { name: 'Switch apps' })).toHaveTextContent('Calculator'),
    );
    await userEvent.keyboard('{/Alt}');
    await expect(onChosen).toHaveBeenCalledWith('calc');
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
});
