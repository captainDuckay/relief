import { signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefDisplayMap } from './display-map';
import { DisplayPlace } from './models';

const laptop: DisplayPlace = {
  id: 'laptop',
  label: 'Laptop',
  x: 0,
  y: 440,
  width: 1600,
  height: 1000,
  primary: true,
};
const desk: DisplayPlace = {
  id: 'desk',
  label: 'Desk screen',
  x: 1600,
  y: 0,
  width: 2560,
  height: 1440,
};

const displays = signal<readonly DisplayPlace[]>([]);
const selected = signal('');

const meta = preview.meta({
  component: ReliefDisplayMap,
  decorators: [moduleMetadata({ imports: [ReliefDisplayMap] })],
  beforeEach: () => {
    displays.set([laptop, desk]);
    selected.set('laptop');
  },
  render: () => ({
    props: { displays, selected },
    template: `<rl-display-map [displays]="displays()" (displaysChange)="displays.set($event)" [(selected)]="selected" />`,
  }),
});

const centreOf = (element: Element) => {
  const box = element.getBoundingClientRect();
  return { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
};

export const Default = meta.story();

/** Let go of a display and it settles against the nearest side of another. */
export const Drag = meta.story({
  play: async ({ canvas, userEvent }) => {
    const moved = await canvas.findByRole('button', { name: 'Laptop' });
    const start = centreOf(moved);
    const other = canvas.getByRole('button', { name: 'Desk screen' }).getBoundingClientRect();
    const end = { clientX: other.right + 60, clientY: start.clientY };
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: moved, coords: start },
      { target: moved, coords: end },
      { keys: '[/MouseLeft]', target: moved, coords: end },
    ]);
    await waitFor(() => expect(displays().find(({ id }) => id === 'laptop')!.x).toBe(2560));
    await expect(displays().find(({ id }) => id === 'desk')!.x).toBe(0);
  },
});

export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Desk screen' }));
    await expect(selected()).toBe('desk');
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(displays().find(({ id }) => id === 'laptop')!.y).toBe(1440));
    await expect(canvas.getByRole('button', { name: 'Desk screen' })).toHaveFocus();
  },
});

export const Single = meta.story({ beforeEach: () => displays.set([laptop]) });
