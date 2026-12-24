import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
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
