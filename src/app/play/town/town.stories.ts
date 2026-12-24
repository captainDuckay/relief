import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { MOST_RESIDENTS } from './constants';
import { Town } from './town';

const meta = preview.meta({ component: Town, parameters: { reliefBare: true } });

export const Day = meta.story({
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('14 live here')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Invite someone' }));
    await expect(await canvas.findByText('15 live here')).toBeInTheDocument();
  },
});

export const Night = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('switch', { name: 'Night' }));
    await waitFor(() =>
      expect(canvasElement.querySelector('app-stage')?.closest('rl-surface')).toHaveAttribute(
        'data-rl-tone',
        'night',
      ),
    );
  },
});

export const Full = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByText('14 live here');
    const invite = canvas.getByRole('button', { name: 'Invite someone' });
    for (let i = 14; i < MOST_RESIDENTS; i++) invite.click();
    await expect(await canvas.findByText(`${MOST_RESIDENTS} live here`)).toBeInTheDocument();
    await expect(invite).toBeDisabled();
  },
});
