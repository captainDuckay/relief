import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefFabMenu } from './fab-menu';

const onSelected = fn();

const ITEMS = [
  { id: 'plane', label: 'New plane', icon: 'document' },
  { id: 'folder', label: 'New folder', icon: 'folder' },
  { id: 'sketch', label: 'Sketch', icon: 'sparkle' },
  { id: 'alarm', label: 'Alarm', icon: 'clock' },
] as const;

const meta = preview.meta({
  beforeEach: () => {
    onSelected.mockClear();
  },
  title: 'FAB menu',
  component: ReliefFabMenu,
  decorators: [moduleMetadata({ imports: [ReliefFabMenu] })],
  args: { label: 'Create', icon: 'plus', size: 'lg', open: false },
  render: (args) => ({
    props: { ...args, items: ITEMS, onSelected },
    template: `
      <div style="min-height: calc(var(--rl-u) * 150); display: flex; align-items: flex-end; justify-content: flex-end; padding: calc(var(--rl-u) * 10)">
        <rl-fab-menu [label]="label" [icon]="icon" [size]="size" [(open)]="open" [items]="items" (selected)="onSelected($event.id)" />
      </div>`,
  }),
});

export const Closed = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Create' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Sketch' }));
    await expect(onSelected).toHaveBeenCalledWith('sketch');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
  },
});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Create' }));
    // The nearest action takes focus; the arrows climb the stack.
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Alarm' })).toHaveFocus());
    await userEvent.keyboard('{ArrowUp}');
    await expect(canvas.getByRole('menuitem', { name: 'Sketch' })).toHaveFocus();
    await expect(canvas.getByRole('button', { name: 'Close Create' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  },
});

export const Escape = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Create' }));
    await canvas.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
    await expect(canvas.getByRole('button', { name: 'Create' })).toHaveFocus();
  },
});
