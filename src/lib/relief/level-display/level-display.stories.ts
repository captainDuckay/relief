import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { paperMismatches } from '../../../stories/paper';
import { ReliefButton } from '../button/button';
import { ReliefSurface } from '../surface/surface';
import { ReliefLevelDisplay } from './level-display';

const meta = preview.meta({
  component: ReliefLevelDisplay,
  decorators: [moduleMetadata({ imports: [ReliefLevelDisplay, ReliefButton, ReliefSurface] })],
  args: { reading: { icon: 'volume', label: 'Volume', value: 60 }, duration: 0 },
});

export const Volume = meta.story({
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Volume 60%'));
  },
});
export const Muted = meta.story({
  args: { reading: { icon: 'mute', label: 'Volume', value: 0 } },
});
export const Brightness = meta.story({
  args: { reading: { icon: 'sun', label: 'Brightness', value: 100 } },
});

/** It leaves by itself, and comes back for the next change. */
export const Leaves = meta.story({
  render: () => ({
    props: { value: 40, reading: null },
    template: `
      <button rl-button label="Louder" (click)="value = value + 10; reading = { icon: 'volume', label: 'Volume', value: value }"></button>
      <div style="margin-top: calc(var(--rl-u) * 8)"><rl-level-display [reading]="reading" [duration]="400" /></div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    const louder = canvas.getByRole('button', { name: 'Louder' });
    await userEvent.click(louder);
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Volume 50%'));
    await waitFor(() => expect(canvas.getByRole('status')).not.toHaveTextContent('Volume'), {
      timeout: 2000,
    });
    await userEvent.click(louder);
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Volume 60%'));
  },
});

/** Over a pale plane: its paper stops where its outline and hard shadow do. */
export const PaperFollowsOutline = meta.story({
  render: () => ({
    props: { reading: { icon: 'sun', label: 'Brightness', value: 30 } },
    template: `
      <div style="position: relative; padding: calc(var(--rl-u) * 10)">
        <rl-surface tone="pale" style="position: absolute; inset: 0" />
        <rl-level-display [reading]="reading" [duration]="0" />
      </div>`,
  }),
  play: async ({ canvas }) => {
    const display = canvas.getByRole('status');
    await waitFor(() => expect(display.querySelector('.rl-paper')).not.toBeNull());
    await waitFor(() => expect(paperMismatches(display)).toEqual([]));
  },
});
