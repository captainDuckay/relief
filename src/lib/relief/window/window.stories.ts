import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { readPitch } from '../core/painter';
import { tileGeometry } from '../core/functions';
import { ReliefButton } from '../button/button';
import { ReliefDesktop } from '../desktop/desktop';
import { ReliefText } from '../text/text';
import { ReliefWindow } from './window';

const onClosed = fn();

const meta = preview.meta({
  beforeEach: () => {
    onClosed.mockClear();
  },
  title: 'Window',
  component: ReliefWindow,
  decorators: [
    moduleMetadata({ imports: [ReliefWindow, ReliefDesktop, ReliefText, ReliefButton] }),
  ],
  parameters: { reliefBare: true },
  render: () => ({
    props: { onClosed },
    template: `
      <rl-desktop style="height: 100vh">
        <rl-window title="Notes" [x]="12" [y]="10" [width]="150" [height]="80">
          <rl-text text="An inactive window keeps only its title." fill />
        </rl-window>
        <rl-window title="Tiles" [x]="60" [y]="40" [width]="160" [height]="90" (closed)="onClosed()">
          <rl-text text="The active window has stripes, a close box, a zoom box and a grip." fill />
        </rl-window>
      </rl-desktop>`,
  }),
});

export const Stacked = meta.story({
  play: async ({ canvas, userEvent }) => {
    const notes = canvas.getByRole('dialog', { name: 'Notes' });
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    await expect(tiles).toHaveClass('active');
    await userEvent.click(notes);
    await waitFor(() => expect(notes).toHaveClass('active'));
    await expect(tiles).not.toHaveClass('active');
  },
});

export const DragFollowsPointer = meta.story({
  parameters: { reliefPitch: 3.25 },
  play: async ({ canvas, userEvent }) => {
    const moved = canvas.getByRole('dialog', { name: 'Tiles' });
    const title = canvas.getByLabelText('Move Tiles with the arrow keys');
    const tile = tileGeometry(readPitch(moved), devicePixelRatio).cssTile;
    const before = moved.getBoundingClientRect();
    const grab = title.getBoundingClientRect();
    const start = {
      clientX: grab.left + grab.width / 2,
      clientY: grab.top + grab.height / 2,
    };
    const pull = { x: -90, y: -45 };
    const end = {
      clientX: start.clientX + pull.x,
      clientY: start.clientY + pull.y,
    };
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: title, coords: start },
      { target: title, coords: end },
      { keys: '[/MouseLeft]', target: title, coords: end },
    ]);
    await waitFor(() => {
      const after = moved.getBoundingClientRect();
      expect(Math.abs(after.left - before.left - pull.x)).toBeLessThanOrEqual(tile / 2);
      expect(Math.abs(after.top - before.top - pull.y)).toBeLessThanOrEqual(tile / 2);
    });
  },
});
export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    const before = tiles.style.left;
    canvas.getByLabelText('Move Tiles with the arrow keys').focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(tiles.style.left).not.toBe(before));
    await userEvent.click(canvas.getByRole('button', { name: 'Close Tiles' }));
    await expect(onClosed).toHaveBeenCalled();
  },
});

export const FocusPastEdge = meta.story({
  render: () => ({
    template: `
      <rl-desktop style="height: 100vh; width: calc(var(--rl-u) * 200)">
        <rl-window title="Draft" [x]="120" [y]="10" [width]="200" [height]="60">
          <div class="rl-row">
            <button rl-button label="Save"></button>
            <button rl-button label="Send"></button>
            <button rl-button label="Print"></button>
          </div>
        </rl-window>
      </rl-desktop>`,
  }),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const desktop = canvasElement.querySelector('rl-desktop')!;
    const draft = canvas.getByRole('dialog', { name: 'Draft' });
    const hidden = canvas.getByRole('button', { name: 'Print' });
    const edge = desktop.getBoundingClientRect().right;
    await waitFor(() => expect(hidden.getBoundingClientRect().left).toBeGreaterThan(edge));
    const before = draft.getBoundingClientRect();

    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await userEvent.tab();
    await userEvent.tab();

    await expect(hidden).toHaveFocus();
    await expect(desktop.scrollLeft).toBe(0);
    await expect(desktop.scrollTop).toBe(0);
    const after = draft.getBoundingClientRect();
    await expect(after.left).toBe(before.left);
    await expect(after.top).toBe(before.top);
  },
});
