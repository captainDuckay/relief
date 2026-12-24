import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { LEVELS } from './constants';
import { Island } from './island';

const meta = preview.meta({ component: Island, parameters: { reliefBare: true } });

export const Sheets = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const sheets = canvasElement.querySelectorAll('app-stage rl-tiles');
    await expect(sheets).toHaveLength(LEVELS.length + 1);
    await userEvent.click(canvas.getByRole('button', { name: 'New island' }));
  },
});

export const Digging = meta.story({
  play: async ({ canvas, userEvent }) => {
    const dig = canvas.getByRole('button', { name: 'Dig' });
    await userEvent.click(dig);
    await expect(dig).toHaveAttribute('aria-pressed', 'true');
  },
});
