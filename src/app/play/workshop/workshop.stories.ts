import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Workshop } from './workshop';

const meta = preview.meta({ component: Workshop, parameters: { reliefBare: true } });

export const Heart = meta.story();

export const Bricks = meta.story({
  play: async ({ canvas, userEvent }) => {
    const plan = canvas.getByRole('switch', { name: 'Show bricks' });
    await userEvent.click(plan);
    await expect(plan).toBeChecked();
  },
});

export const Word = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Start from a word' }), 'Hi');
    await expect(canvas.getByRole('button', { name: 'Save 3D model' })).toBeEnabled();
  },
});

export const Empty = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(canvas.getByRole('button', { name: 'Save 3D model' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Save knitting' })).toBeDisabled();
  },
});

export const ClearedThenResized = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const stage = canvasElement.querySelector('app-stage') as HTMLElement;
    const tiles = stage.querySelector('rl-tiles') as HTMLElement;
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    const before = tiles.offsetWidth;
    stage.style.width = '210px';
    await waitFor(() => expect(tiles.offsetWidth).not.toBe(before));
    await expect(canvas.getByRole('button', { name: 'Save 3D model' })).toBeDisabled();
  },
});
