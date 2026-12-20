import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { ReliefSheet } from '../sheet/sheet';
import { ReliefNavDrawer } from './nav-drawer';

const DESTINATIONS = [
  { id: 'inbox', label: 'Inbox', icon: 'folder', badge: 24, section: 'Mail' },
  { id: 'starred', label: 'Starred', icon: 'star' },
  { id: 'sent', label: 'Sent', icon: 'arrow-left' },
  { id: 'trash', label: 'Trash', icon: 'trash', badge: 'New' },
  { id: 'pale', label: 'Pale planes', icon: 'sun', section: 'Planes' },
  { id: 'night', label: 'Night planes', icon: 'moon', badge: 3 },
  { id: 'shared', label: 'Shared with me', icon: 'user' },
] as const;

const meta = preview.meta({
  title: 'Navigation drawer',
  component: ReliefNavDrawer,
  decorators: [moduleMetadata({ imports: [ReliefNavDrawer, ReliefSheet, ReliefButton] })],
  args: { label: 'Mail', selected: 'inbox', selectedChange: fn() },
  render: (args) => ({
    props: { ...args, destinations: DESTINATIONS },
    template: `
      <div style="width: calc(var(--rl-u) * 130); padding: calc(var(--rl-u) * 6)">
        <nav rl-nav-drawer [label]="label" [destinations]="destinations" [selected]="selected" (selectedChange)="selectedChange($event)"></nav>
      </div>`,
  }),
});

export const Standard = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Night planes, 3 new' }));
    await expect(args.selectedChange).toHaveBeenCalledWith('night');
    await expect(canvas.getByRole('heading', { name: 'Planes' })).toBeVisible();
  },
});

export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: 'Inbox, 24 new' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('button', { name: 'Starred' })).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('button', { name: 'Shared with me' })).toHaveFocus();
  },
});

export const Modal = meta.story({
  parameters: { reliefBare: true },
  render: () => ({
    props: { open: false, selected: 'inbox', destinations: DESTINATIONS },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="tonal" icon="menu" label="Menu" (click)="open = true"></button>
      </div>
      <dialog rl-sheet side="start" title="Relief Mail" [(open)]="open" [width]="140">
        <nav rl-nav-drawer label="Mail" [destinations]="destinations" [(selected)]="selected" (selectedChange)="open = false"></nav>
      </dialog>`,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }));
    const drawer = canvas.getByRole('dialog', { name: 'Relief Mail' });
    await expect(drawer).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Starred' }));
    await waitFor(() => expect(drawer).not.toBeVisible());
  },
});
