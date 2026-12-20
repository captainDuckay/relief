import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefSlider } from '../slider/slider';
import { ReliefSwitch } from '../switch/switch';
import { ReliefPopover } from './popover';

const meta = preview.meta({
  title: 'Popover',
  component: ReliefPopover,
  decorators: [
    moduleMetadata({ imports: [ReliefPopover, ReliefIconButton, ReliefSwitch, ReliefSlider] }),
  ],
  render: () => ({
    props: { volume: 60 },
    template: `
      <div style="padding: calc(var(--rl-u) * 8); min-height: calc(var(--rl-u) * 110); display: flex; justify-content: flex-end">
        <rl-popover label="Control centre" [width]="130">
          <button rl-popover-trigger rl-icon-button icon="sliders" label="Control centre"></button>
          <div style="display: flex; flex-direction: column; gap: calc(var(--rl-u) * 4)">
            <label rl-switch label="Network" [checked]="true"></label>
            <label rl-switch label="Do not disturb"></label>
            <rl-slider label="Volume" [length]="100" unit="%" [(value)]="volume" />
          </div>
        </rl-popover>
      </div>`,
  }),
});

export const ControlCentre = meta.story({
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Control centre' });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    await expect(canvas.getByRole('dialog', { name: 'Control centre' })).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
});
