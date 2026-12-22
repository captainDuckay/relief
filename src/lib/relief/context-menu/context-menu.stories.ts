import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefText } from '../text/text';
import { ReliefContextMenu } from './context-menu';

const onSelected = fn();

const meta = preview.meta({
  beforeEach: () => {
    onSelected.mockClear();
  },
  title: 'Context menu',
  component: ReliefContextMenu,
  decorators: [moduleMetadata({ imports: [ReliefContextMenu, ReliefText] })],
  render: () => ({
    props: {
      onSelected,
      items: [
        { value: 'open', label: 'Open', shortcut: '⌘O' },
        { value: 'info', label: 'Get Info', shortcut: '⌘I' },
        { divider: true },
        { value: 'trash', label: 'Move to Trash', icon: 'trash' },
      ],
    },
    template: `
      <div tabindex="0" aria-label="Right-click area" style="margin: calc(var(--rl-u) * 10); height: calc(var(--rl-u) * 80); border: var(--rl-u) dashed currentColor; padding: calc(var(--rl-u) * 6)">
        <rl-text text="Right-click here, or press Shift+F10." />
        <rl-context-menu label="File" [items]="items" (selected)="onSelected($event.value)" />
      </div>`,
  }),
});

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.pointer({
      keys: '[MouseRight]',
      target: canvas.getByLabelText('Right-click area'),
    });
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Get Info' }));
    await expect(onSelected).toHaveBeenCalledWith('info');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
  },
});

export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByLabelText('Right-click area').focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Open' })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
  },
});

export const Nested = meta.story({
  render: () => ({
    props: {
      outerItems: [
        { value: 'folder', label: 'New Folder' },
        { value: 'settings', label: 'Settings…' },
      ],
      innerItems: [
        { value: 'open', label: 'Open' },
        { value: 'info', label: 'Get Info' },
      ],
    },
    template: `
      <div tabindex="0" aria-label="Desktop area" style="margin: calc(var(--rl-u) * 10); height: calc(var(--rl-u) * 100); border: var(--rl-u) dashed currentColor; padding: calc(var(--rl-u) * 6)">
        <rl-text text="Right-click for the desktop." />
        <rl-context-menu label="Desktop" [items]="outerItems" />
        <div tabindex="0" aria-label="File area" style="margin-top: calc(var(--rl-u) * 6); height: calc(var(--rl-u) * 50); border: var(--rl-u) dashed currentColor; padding: calc(var(--rl-u) * 6)">
          <rl-text text="Right-click for the file." />
          <rl-context-menu label="File" [items]="innerItems" />
        </div>
      </div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.pointer({
      keys: '[MouseRight]',
      target: canvas.getByLabelText('Desktop area'),
    });
    await waitFor(() => expect(canvas.getByRole('menu', { name: 'Desktop' })).toHaveFocus());
    await expect(canvas.getAllByRole('menu')).toHaveLength(1);

    await userEvent.pointer({ keys: '[MouseRight]', target: canvas.getByLabelText('File area') });
    await waitFor(() => expect(canvas.getByRole('menu', { name: 'File' })).toHaveFocus());
    await expect(canvas.getAllByRole('menu')).toHaveLength(1);
  },
});

export const NestedShiftF10 = Nested.extend({
  play: async ({ canvas, userEvent }) => {
    canvas.getByLabelText('File area').focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Open' })).toHaveFocus());
    await expect(canvas.getAllByRole('menu')).toHaveLength(1);
  },
});

export const NestedMenuKey = Nested.extend({
  play: async ({ canvas, userEvent }) => {
    canvas.getByLabelText('File area').focus();
    await userEvent.keyboard('{ContextMenu}');
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Open' })).toHaveFocus());
    await expect(canvas.getAllByRole('menu')).toHaveLength(1);
  },
});

export const NestedWhileOuterOpen = Nested.extend({
  play: async ({ canvas, userEvent }) => {
    await userEvent.pointer({
      keys: '[MouseRight]',
      target: canvas.getByLabelText('Desktop area'),
    });
    await waitFor(() => expect(canvas.getByRole('menu', { name: 'Desktop' })).toHaveFocus());

    canvas.getByLabelText('File area').focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Open' })).toHaveFocus());
    await expect(canvas.queryByRole('menu', { name: 'Desktop' })).toBeNull();
  },
});
