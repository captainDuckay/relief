import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { hitAt } from '../../../stories/pointer';
import { ReliefText } from '../text/text';
import { ReliefAreaPicker } from './area-picker';

const onTaken = fn();
const onCancelled = fn();

const meta = preview.meta({
  component: ReliefAreaPicker,
  beforeEach: () => {
    onTaken.mockClear();
    onCancelled.mockClear();
  },
  decorators: [moduleMetadata({ imports: [ReliefAreaPicker, ReliefText] })],
  parameters: { reliefBare: true },
  render: () => ({
    props: { onTaken, onCancelled },
    template: `
      <div style="position: relative; height: 100vh">
        <rl-text style="margin: calc(var(--rl-u) * 70) calc(var(--rl-u) * 84)" text="It stays in view." />
        <rl-area-picker (taken)="onTaken($event)" (cancelled)="onCancelled()" />
      </div>`,
  }),
});

const areaOf = (canvasElement: HTMLElement) =>
  canvasElement.querySelector('.area')!.getBoundingClientRect();

/** It begins in the middle; Enter takes it as it is. */
export const Middle = meta.story({
  play: async ({ canvas, userEvent }) => {
    const area = await canvas.findByRole('button', { name: /pixels/ });
    await waitFor(() => expect(area).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await expect(onTaken).toHaveBeenCalledOnce();
  },
});

/** Drag across the screen for an area of any size. */
export const DraggedOut = meta.story({
  play: async ({ canvasElement, userEvent }) => {
    await waitFor(() => expect(canvasElement.querySelector('.area')).not.toBeNull());
    const from = { clientX: 40, clientY: 30 };
    const to = { clientX: 340, clientY: 210 };
    const target = hitAt(from);
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target, coords: from },
      { target, coords: to },
      { keys: '[/MouseLeft]', target, coords: to },
    ]);
    await waitFor(() => {
      const area = areaOf(canvasElement);
      expect(Math.abs(area.left - from.clientX)).toBeLessThan(4);
      expect(Math.abs(area.right - to.clientX)).toBeLessThan(4);
      expect(Math.abs(area.bottom - to.clientY)).toBeLessThan(4);
    });
  },
});

/** A corner pulls two sides at once and leaves the others. */
export const PulledByACorner = meta.story({
  play: async ({ canvasElement, userEvent }) => {
    await waitFor(() => expect(canvasElement.querySelector('.area')).not.toBeNull());
    const before = areaOf(canvasElement);
    const from = { clientX: before.right, clientY: before.bottom };
    const to = { clientX: before.right - 90, clientY: before.bottom - 60 };
    const target = hitAt(from);
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target, coords: from },
      { target, coords: to },
      { keys: '[/MouseLeft]', target, coords: to },
    ]);
    await waitFor(() => expect(areaOf(canvasElement).width).toBeLessThan(before.width - 80));
    await expect(areaOf(canvasElement).left).toBe(before.left);
    await expect(areaOf(canvasElement).top).toBe(before.top);
  },
});

/** Arrows move it, Shift and the arrows resize it, Escape leaves. */
export const ByKeyboard = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: /pixels/ })).toHaveFocus());
    const before = areaOf(canvasElement);
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(areaOf(canvasElement).left).toBeLessThan(before.left));
    await expect(areaOf(canvasElement).width).toBe(before.width);
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    await waitFor(() => expect(areaOf(canvasElement).height).toBeGreaterThan(before.height));
    await userEvent.keyboard('{Escape}');
    await expect(onCancelled).toHaveBeenCalledOnce();
    await expect(onTaken).not.toHaveBeenCalled();
  },
});
