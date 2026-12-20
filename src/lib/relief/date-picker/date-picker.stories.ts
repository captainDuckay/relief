import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { hitAt, pointOnTiles } from '../../../stories/pointer';
import { ReliefDatePicker } from './date-picker';

const cell = 20;
const head = 14;
const december2026 = { firstWeekday: 1, rows: 5 };
const dayGrid = { width: 7 * cell, height: head + december2026.rows * cell };
const yearGrid = { width: 7 * cell, height: 4 * 22 };

function dayCentre(day: number) {
  const slot = december2026.firstWeekday + day - 1;
  return {
    x: (slot % 7) * cell + cell / 2,
    y: head + Math.floor(slot / 7) * cell + cell / 2,
  };
}

const meta = preview.meta({
  title: 'Date picker',
  component: ReliefDatePicker,
  args: { value: '2026-12-24', locale: 'en', valueChange: fn() },
});

export const Chosen = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const day = canvas.getByRole('button', { name: /December 28, 2026/ });
    await userEvent.click(day);
    await expect(day).toHaveAttribute('aria-pressed', 'true');
    await expect(args.valueChange).toHaveBeenCalledWith('2026-12-28');
  },
});
export const PointerOnDays = meta.story({
  play: async ({ canvasElement, userEvent, args }) => {
    const tiles = canvasElement.querySelector('rl-date-picker .grid rl-tiles')!;
    for (const day of [1, 6, 26, 27, 31]) {
      const coords = pointOnTiles(tiles, dayGrid, dayCentre(day));
      const target = hitAt(coords);
      await expect(target).toHaveAccessibleName(new RegExp(`December ${day}, 2026`));
      await userEvent.pointer([
        { target, coords },
        { keys: '[MouseLeft]', target, coords },
      ]);
      await expect(args.valueChange).toHaveBeenLastCalledWith(
        `2026-12-${`${day}`.padStart(2, '0')}`,
      );
      await expect(target).toHaveAttribute('aria-pressed', 'true');
    }
  },
});
export const PointerOnYears = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /December 2026, choose year/ }));
    const tiles = canvasElement.querySelector('rl-date-picker .grid rl-tiles')!;
    const columnWidth = yearGrid.width / 3;
    const pillWidth = Math.round(columnWidth) - 8;
    const firstYear = 2022;
    for (let i = 0; i < 12; i++) {
      const pillLeft = Math.round((i % 3) * columnWidth) + 4;
      const y = Math.floor(i / 3) * 22 + 11;
      for (const x of [pillLeft + 1, pillLeft + pillWidth - 1]) {
        const target = hitAt(pointOnTiles(tiles, yearGrid, { x, y }));
        await expect(target).toHaveAccessibleName(`${firstYear + i}`);
      }
    }
    const coords = pointOnTiles(tiles, yearGrid, { x: 2 * columnWidth + 5, y: 3 * 22 + 11 });
    const target = hitAt(coords);
    await userEvent.pointer({ keys: '[MouseLeft]', target, coords });
    await expect(
      canvas.getByRole('button', { name: /December 2033, choose year/ }),
    ).toBeInTheDocument();
  },
});
export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: /December 24, 2026/ }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /December 31, 2026/ })).toHaveFocus(),
    );
  },
});
export const Empty = meta.story({ args: { value: '' } });
export const Range = meta.story({
  args: {
    mode: 'range',
    value: '2026-12-21',
    end: '2026-12-27',
    endChange: fn(),
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('button', { name: /December 24, 2026, in range/ }),
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: /December 9, 2026/ }));
    await expect(args.valueChange).toHaveBeenLastCalledWith('2026-12-09');
    await expect(args.endChange).toHaveBeenLastCalledWith('');
    await userEvent.click(canvas.getByRole('button', { name: /December 4, 2026/ }));
    await expect(args.valueChange).toHaveBeenLastCalledWith('2026-12-04');
    await expect(args.endChange).toHaveBeenLastCalledWith('2026-12-09');
  },
});
export const Years = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /December 2026, choose year/ }));
    const years = canvas.getByRole('group', { name: 'Years' });
    await expect(years).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: '2028' }));
    await expect(
      canvas.getByRole('button', { name: /December 2028, choose year/ }),
    ).toBeInTheDocument();
  },
});
