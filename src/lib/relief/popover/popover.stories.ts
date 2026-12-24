import { signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { framesRequestedAtRest, inkOf, isPainted } from '../../../stories/tiles';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefSlider } from '../slider/slider';
import { ReliefSwitch } from '../switch/switch';
import { ReliefPopover } from './popover';

const STANDARD_VOLUME = 60;
const volume = signal(STANDARD_VOLUME);

const contentTiles = (panel: Element): Element[] => [
  ...panel.querySelectorAll('[rl-switch] rl-tiles, rl-slider rl-tiles'),
];

async function contentWhenAddedToPage(
  canvasElement: HTMLElement,
  open: () => Promise<void>,
): Promise<{ readonly painted: boolean[]; readonly ink: string[] }> {
  const popover = canvasElement.querySelector('rl-popover')!;
  const added = new Promise<{ painted: boolean[]; ink: string[] }>((resolve) => {
    const observer = new MutationObserver(() => {
      const panel = popover.querySelector('[role=dialog]');
      if (!panel) return;
      observer.disconnect();
      const tiles = contentTiles(panel);
      resolve({ painted: tiles.map(isPainted), ink: tiles.map(inkOf) });
    });
    observer.observe(popover, { childList: true, subtree: true });
  });
  await open();
  return added;
}

const meta = preview.meta({
  beforeEach: () => {
    volume.set(STANDARD_VOLUME);
  },
  title: 'Popover',
  component: ReliefPopover,
  decorators: [
    moduleMetadata({ imports: [ReliefPopover, ReliefIconButton, ReliefSwitch, ReliefSlider] }),
  ],
  render: () => ({
    props: { volume },
    template: `
      <div style="padding: calc(var(--rl-u) * 8); min-height: calc(var(--rl-u) * 110); display: flex; justify-content: flex-end">
        <rl-popover label="Control centre" [width]="130">
          <button rl-popover-trigger rl-icon-button icon="sliders" label="Control centre"></button>
          <div style="display: flex; flex-direction: column; gap: calc(var(--rl-u) * 4)">
            <label rl-switch label="Network" [checked]="true"></label>
            <label rl-switch label="Do not disturb"></label>
            <rl-slider label="Volume" [length]="100" unit="%" [(value)]="volume" />
          </div>
        </rl-popover>
      </div>`,
  }),
});

export const ControlCentre = meta.story({
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Control centre' });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    await expect(canvas.getByRole('dialog', { name: 'Control centre' })).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
});

/** The content of a closed popover exists but is not on the page: it must cost nothing. */
export const ClosedAtRest = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await waitFor(async () => expect(await framesRequestedAtRest()).toBe(0));
  },
});

export const OpenedAgain = meta.story({
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const trigger = canvas.getByRole('button', { name: 'Control centre' });
    const open = () => contentWhenAddedToPage(canvasElement, () => userEvent.click(trigger));
    const close = async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
    };
    const allPainted = [true, true, true];

    const first = await open();
    await step('Painted when it first opens', () => expect(first.painted).toEqual(allPainted));

    await close();
    const second = await open();
    await step('Still painted when it opens again', async () => {
      await expect(second.painted).toEqual(allPainted);
      await expect(second.ink).toEqual(first.ink);
    });

    await close();
    volume.set(20);
    await waitFor(async () => expect(await framesRequestedAtRest()).toBe(0));
    const third = await open();
    await step('Shows a volume that changed while it was closed', async () => {
      await expect(third.painted).toEqual(allPainted);
      await expect(third.ink.slice(0, 2)).toEqual(first.ink.slice(0, 2));
      await expect(third.ink[2]).not.toBe(first.ink[2]);
    });
  },
});
