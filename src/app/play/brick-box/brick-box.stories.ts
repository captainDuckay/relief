import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { BrickBox } from './brick-box';

const meta = preview.meta({ component: BrickBox, parameters: { reliefBare: true } });

export const Rocket = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('1736 in use, 2464 spare')).toBeInTheDocument();
  },
});

export const Clock = meta.story({
  play: async ({ canvas, userEvent }) => {
    const clock = canvas.getByRole('button', { name: 'Clock' });
    await userEvent.click(clock);
    await expect(clock).toHaveAttribute('aria-pressed', 'true');
  },
});

export const Word = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Word' }));
    const field = await canvas.findByRole('textbox', { name: 'Word' });
    await userEvent.clear(field);
    await expect(await canvas.findByText('0 in use, 4200 spare')).toBeInTheDocument();
    await userEvent.type(field, 'Hi');
    await expect(canvas.queryByText('0 in use, 4200 spare')).toBeNull();
  },
});
