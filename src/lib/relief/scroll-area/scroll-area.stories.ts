import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefText } from '../text/text';
import { ReliefScrollArea } from './scroll-area';

const meta = preview.meta({
  title: 'Scroll area',
  component: ReliefScrollArea,
  decorators: [moduleMetadata({ imports: [ReliefScrollArea, ReliefText] })],
  render: () => ({
    props: {
      lines: Array.from({ length: 24 }, (_, i) => `Line ${i + 1}: every pixel is a place.`),
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 10)">
        <rl-scroll-area label="Lines" style="height: calc(var(--rl-u) * 90); width: calc(var(--rl-u) * 170)">
          @for (line of lines; track line) {
            <div style="padding: calc(var(--rl-u) * 2) 0"><rl-text [text]="line" /></div>
          }
        </rl-scroll-area>
      </div>`,
  }),
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    const region = canvas.getByLabelText('Lines');
    region.scrollTop = 120;
    region.dispatchEvent(new Event('scroll'));
    await waitFor(() => expect(region.scrollTop).toBeGreaterThan(0));
  },
});
