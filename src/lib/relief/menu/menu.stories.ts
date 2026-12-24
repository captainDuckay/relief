import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { paperMismatches } from '../../../stories/paper';
import { ReliefSurface } from '../surface/surface';
import { formatKeys } from '../shortcuts/functions';
import { ReliefMenu } from './menu';

const items = [
  { value: 'undo', label: 'Undo', shortcut: '⌘Z' },
  { divider: true },
  { value: 'cut', label: 'Cut', shortcut: '⌘X' },
  { value: 'copy', label: 'Copy', shortcut: '⌘C' },
  { value: 'paste', label: 'Paste', shortcut: '⌘V' },
  { value: 'clear', label: 'Clear', disabled: true },
];

const meta = preview.meta({
  title: 'Menu',
  component: ReliefMenu,
  args: { label: 'Edit', items, variant: 'button', selected: fn() },
  parameters: { reliefPitch: 3 },
});

export const Button = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit' }));
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Copy' }));
    await expect(args.selected).toHaveBeenCalledWith(expect.objectContaining({ value: 'copy' }));
  },
});
export const Bar = meta.story({
  args: {
    variant: 'bar',
    label: 'File',
    items: [
      { value: 'new', label: 'New plane', icon: 'plus', shortcut: '⌘N' },
      { value: 'open', label: 'Open…', icon: 'folder' },
      { divider: true },
      { value: 'close', label: 'Close', checked: true },
    ],
  },
});
/** Disabled items stay readable in quiet ink, and never invert, not even under the pointer. */
export const DisabledItems = meta.story({
  args: {
    items: [
      { value: 'open', label: 'Open', shortcut: '⌘O' },
      { value: 'info', label: 'Get Info', shortcut: '⌘I', disabled: true },
      { value: 'select-all', label: 'Select All', shortcut: '⌘A', disabled: true },
      { divider: true },
      { value: 'grid', label: 'Show grid', checked: true, disabled: true },
      { value: 'trash', label: 'Move to Trash', icon: 'trash', disabled: true },
    ],
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit' }));
    const selectAll = canvas.getByRole('menuitem', { name: 'Select All' });
    await expect(selectAll).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(selectAll);
    await expect(args.selected).not.toHaveBeenCalled();
    await expect(canvas.getByRole('menu')).toBeVisible();
  },
});
export const DisabledTrigger = meta.story({ args: { disabled: true } });
export const DisabledBarTrigger = meta.story({ args: { variant: 'bar', disabled: true } });
export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: 'Edit' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('menu')).toBeVisible();
  },
});

/** An arrow key with Ctrl, Alt or Cmd is somebody's shortcut, and leaves the menu closed. */
export const ShortcutOnTrigger = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: 'Edit' }).focus();
    for (const key of ['Control', 'Alt', 'Meta']) {
      await userEvent.keyboard(`{${key}>}{ArrowDown}{/${key}}`);
      await expect(canvas.queryByRole('menu')).toBeNull();
    }
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('menu')).toBeVisible();
  },
});

/** Every modifier and arrow a shortcut can hold, written the way a Mac does. */
export const MacShortcuts = meta.story({
  args: {
    items: [
      { value: 'new', label: 'New Folder', shortcut: formatKeys('alt+n', 'mac') },
      { value: 'full', label: 'Full Screen', shortcut: formatKeys('ctrl+mod+f', 'mac') },
      { value: 'redo', label: 'Redo', shortcut: formatKeys('mod+shift+z', 'mac') },
      { divider: true },
      { value: 'up', label: 'Move Up', shortcut: formatKeys('ctrl+alt+arrowup', 'mac') },
      { value: 'down', label: 'Move Down', shortcut: formatKeys('ctrl+alt+arrowdown', 'mac') },
      { value: 'back', label: 'Back', shortcut: formatKeys('mod+arrowleft', 'mac') },
      { value: 'forward', label: 'Forward', shortcut: formatKeys('mod+arrowright', 'mac') },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit' }));
    await expect(canvas.getByRole('menu', { name: 'Edit' })).toBeVisible();
    await expect(canvas.getByRole('menuitem', { name: 'New Folder' })).toBeVisible();
  },
});

/** Open over a pale plane: the panel's paper stops where its outline and hard shadow do. */
export const PaperFollowsOutline = meta.story({
  decorators: [moduleMetadata({ imports: [ReliefSurface] })],
  render: (args) => ({
    props: args,
    template: `
      <rl-menu [label]="label" [items]="items" (selected)="selected($event)" />
      <rl-surface tone="pale" style="width: calc(var(--rl-u) * 140); height: calc(var(--rl-u) * 110)" />`,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit' }));
    const panel = canvas.getByRole('menu', { name: 'Edit' });
    await waitFor(() => expect(paperMismatches(panel)).toEqual([]));
  },
});
