import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { tileGeometry } from '../core/functions';
import { readPitch } from '../core/painter';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefTooltip } from './tooltip';

const meta = preview.meta({
  title: 'Tooltip',
  component: ReliefTooltip,
  decorators: [moduleMetadata({ imports: [ReliefTooltip, ReliefIconButton] })],
  args: { text: 'Keep it', align: 'center' },
  render: (args) => ({
    props: args,
    template: `
      <div style="padding-top: calc(var(--rl-u) * 20)">
        <rl-tooltip [text]="text" [align]="align"><button rl-icon-button icon="star" label="Star"></button></rl-tooltip>
      </div>
    `,
  }),
});

export const OnHover = meta.story({
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Star' });
    await userEvent.hover(button);
    await expect(button).toHaveAttribute('aria-describedby');
  },
});
export const AlignedEnd = meta.story({ args: { align: 'end', text: 'Search mail' } });

/** The point sits over the middle of the content, however large a tile is drawn. */
export const PointsAtContent = meta.story({
  args: { align: 'start', text: 'Search mail' },
  parameters: { reliefPitch: 2 },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Star' });
    await userEvent.hover(button);
    const ink = await waitFor(() => {
      const found = canvasElement.querySelector<HTMLCanvasElement>('.bubble canvas.ink');
      if (!found?.width) throw new Error('No bubble yet');
      return found;
    });
    const tile = tileGeometry(readPitch(button), devicePixelRatio).cssTile;
    const pointCentre = () => {
      const box = ink.getBoundingClientRect();
      const scale = ink.width / box.width;
      const y = Math.floor(ink.height - (tile * scale) / 2);
      const row = ink.getContext('2d')!.getImageData(0, y, ink.width, 1).data;
      const lit = Array.from({ length: ink.width }, (_, x) => x).filter((x) => row[x * 4 + 3]);
      if (!lit.length) throw new Error('No point yet');
      return box.left + (lit[0] + lit[lit.length - 1] + 1) / 2 / scale;
    };
    const content = canvasElement.querySelector('rl-tooltip')!.getBoundingClientRect();
    await waitFor(() =>
      expect(Math.abs(pointCentre() - (content.left + content.width / 2))).toBeLessThanOrEqual(
        tile,
      ),
    );
  },
});
