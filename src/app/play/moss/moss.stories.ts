import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Moss } from './moss';

const meta = preview.meta({ component: Moss, parameters: { reliefBare: true } });

export const Coral = meta.story();

export const Maze = meta.story({
  play: async ({ canvas, userEvent }) => {
    const maze = canvas.getByRole('button', { name: 'Maze' });
    await userEvent.click(maze);
    await expect(maze).toHaveAttribute('aria-pressed', 'true');
  },
});

export const Spots = meta.story({
  play: async ({ canvas, userEvent }) => {
    const spots = canvas.getByRole('button', { name: 'Spots' });
    await userEvent.click(spots);
    await expect(spots).toHaveAttribute('aria-pressed', 'true');
  },
});
