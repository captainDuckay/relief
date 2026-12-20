import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefDock } from './dock';

const onLaunched = fn();

const meta = preview.meta({
  beforeEach: () => {
    onLaunched.mockClear();
  },
  title: 'Dock',
  component: ReliefDock,
  decorators: [moduleMetadata({ imports: [ReliefDock] })],
  render: () => ({
    props: {
      onLaunched,
      items: [
        { id: 'hd', label: 'Relief HD', icon: 'disk', running: true },
        { id: 'mail', label: 'Mail', icon: 'mail' },
        { id: 'paint', label: 'Paint', icon: 'paint', running: true },
        { id: 'calc', label: 'Calculator', icon: 'calculator' },
        { id: 'clock', label: 'Alarm Clock', icon: 'clock' },
        { id: 'trash', label: 'Trash', icon: 'trash-full' },
      ],
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 30) calc(var(--rl-u) * 10) calc(var(--rl-u) * 10); display: flex; justify-content: center">
        <rl-dock [items]="items" (launched)="onLaunched($event.id)" />
      </div>`,
  }),
});

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Mail' }));
    await expect(onLaunched).toHaveBeenCalledWith('mail');
    canvas.getByRole('button', { name: 'Mail' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Paint, running' })).toHaveFocus();
  },
});

/** The last item lifted: the tightest fit against the pill's rim and rounded end. */
export const LiftedAtEnd = meta.story({
  play: async ({ canvas, userEvent }) => {
    const trash = canvas.getByRole('button', { name: 'Trash' });
    await userEvent.hover(trash);
    await expect(trash).toHaveClass('lifted');
  },
});
