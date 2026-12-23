import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../../.storybook/preview';
import { ReliefBattery } from './battery';

const meta = preview.meta({
  component: ReliefBattery,
  decorators: [moduleMetadata({ imports: [ReliefBattery] })],
  args: { level: 80, charging: false },
});

export const Default = meta.story();
export const Charging = meta.story({ args: { level: 40, charging: true } });
export const Levels = meta.story({
  render: () => ({
    props: { levels: [0, 5, 25, 50, 75, 100] },
    template: `
      <div style="display: flex; gap: calc(var(--rl-u) * 6)">
        @for (level of levels; track level) {
          <rl-battery [level]="level" />
        }
      </div>`,
  }),
});
