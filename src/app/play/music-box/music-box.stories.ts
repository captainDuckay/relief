import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { MusicBox } from './music-box';

const meta = preview.meta({ component: MusicBox, parameters: { reliefBare: true } });

export const Tune = meta.story({
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('22 notes')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Surprise me' }));
    await expect(canvas.queryByText('0 notes')).toBeNull();
  },
});

export const Empty = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(await canvas.findByText('0 notes')).toBeInTheDocument();
  },
});

export const Living = meta.story({
  play: async ({ canvas, userEvent }) => {
    const alive = canvas.getByRole('switch', { name: 'Let it live' });
    await userEvent.click(alive);
    await expect(alive).toBeChecked();
  },
});
