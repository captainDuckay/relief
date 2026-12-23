import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../../.storybook/preview';
import { ReliefSignal } from './signal';

const meta = preview.meta({
  component: ReliefSignal,
  decorators: [moduleMetadata({ imports: [ReliefSignal] })],
  args: { strength: 75, label: 'Moonlight' },
});

export const Default = meta.story();
export const Strengths = meta.story({
  render: () => ({
    props: { strengths: [0, 20, 50, 75, 100] },
    template: `
      <div style="display: flex; gap: calc(var(--rl-u) * 6)">
        @for (strength of strengths; track strength) {
          <rl-signal [strength]="strength" />
        }
      </div>`,
  }),
});
