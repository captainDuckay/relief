import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { SandBox } from './sand-box';

const meta = preview.meta({ component: SandBox, parameters: { reliefBare: true } });

export const Word = meta.story();

/** The letters fall apart, and can be built again. */
export const LetGo = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Let go' }));
    const rebuild = await canvas.findByRole('button', { name: 'Rebuild' }, { timeout: 15_000 });
    await userEvent.click(rebuild);
    await expect(await canvas.findByRole('button', { name: 'Let go' })).toBeInTheDocument();
  },
});

export const Hourglass = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Hourglass' }));
    await expect(canvas.queryByRole('textbox')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Tip over' }));
  },
});
