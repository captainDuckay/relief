import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { paperMismatches } from '../../../stories/paper';
import { ReliefFab } from '../fab/fab';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefSurface } from '../surface/surface';
import { ReliefText } from '../text/text';
import { ReliefToolbar } from './toolbar';

const meta = preview.meta({
  title: 'Toolbar',
  component: ReliefToolbar,
  decorators: [
    moduleMetadata({
      imports: [ReliefToolbar, ReliefIconButton, ReliefFab, ReliefSurface, ReliefText],
    }),
  ],
});

export const Floating = meta.story({
  render: () => ({
    props: { mode: 'pointer' },
    template: `
      <div style="padding: calc(var(--rl-u) * 16); display: flex; gap: calc(var(--rl-u) * 4); align-items: center; justify-content: center">
        <rl-toolbar label="Drawing tools" variant="floating">
          <button rl-icon-button icon="pointer" label="Select" [selected]="mode === 'pointer'" (click)="mode = 'pointer'"></button>
          <button rl-icon-button icon="pen" label="Pen" [selected]="mode === 'pen'" (click)="mode = 'pen'"></button>
          <button rl-icon-button icon="type" label="Text" [selected]="mode === 'text'" (click)="mode = 'text'"></button>
          <button rl-icon-button icon="trash" label="Erase" [selected]="mode === 'erase'" (click)="mode = 'erase'"></button>
        </rl-toolbar>
        <button rl-fab icon="check" label="Done"></button>
      </div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: 'Select' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Pen' })).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('button', { name: 'Erase' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Select' })).toHaveFocus();
  },
});

export const Vertical = meta.story({
  render: () => ({
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <rl-toolbar label="Zoom" variant="floating" orientation="vertical">
          <button rl-icon-button icon="plus" label="Zoom in"></button>
          <button rl-icon-button icon="minus" label="Zoom out"></button>
          <button rl-icon-button icon="eye" label="Fit"></button>
        </rl-toolbar>
      </div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: 'Zoom in' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('button', { name: 'Zoom out' })).toHaveFocus();
  },
});

export const BottomAppBar = meta.story({
  name: 'Docked (bottom app bar)',
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; min-height: calc(var(--rl-u) * 120); max-width: calc(var(--rl-u) * 220); margin: 0 auto">
        <div style="flex: 1; padding: calc(var(--rl-u) * 10)"><rl-text text="A plane, and the actions for it below." /></div>
        <rl-toolbar label="Plane actions">
          <button rl-icon-button icon="star" label="Star"></button>
          <button rl-icon-button icon="folder" label="Move"></button>
          <button rl-icon-button icon="trash" label="Delete"></button>
          <button rl-icon-button icon="search" label="Search"></button>
          <button rl-fab rl-toolbar-fab icon="plus" label="New plane"></button>
        </rl-toolbar>
      </div>`,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('toolbar', { name: 'Plane actions' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'New plane' })).toBeVisible();
  },
});

/** Half over a pale plane with tiles of its own: the pill hides them exactly as far as it steps. */
export const PaperFollowsOutline = meta.story({
  parameters: { reliefPitch: 4 },
  render: () => ({
    template: `
      <div style="position: relative; display: flex; gap: calc(var(--rl-u) * 8); align-items: start; padding: calc(var(--rl-u) * 14)">
        <rl-surface tone="pale" style="position: absolute; top: 0; left: calc(var(--rl-u) * 8); width: calc(var(--rl-u) * 170); height: calc(var(--rl-u) * 44)">
          <rl-text text="What lies under a toolbar shows up to the tiles of its outline, and no further." fill />
        </rl-surface>
        <rl-toolbar label="Drawing tools" variant="floating">
          <button rl-icon-button icon="pointer" label="Select"></button>
          <button rl-icon-button icon="pen" label="Pen"></button>
        </rl-toolbar>
        <rl-toolbar label="Zoom" variant="floating" orientation="vertical">
          <button rl-icon-button icon="plus" label="Zoom in"></button>
          <button rl-icon-button icon="minus" label="Zoom out"></button>
        </rl-toolbar>
      </div>`,
  }),
  play: async ({ canvas }) => {
    for (const name of ['Drawing tools', 'Zoom']) {
      const toolbar = canvas.getByRole('toolbar', { name });
      await waitFor(() => expect(paperMismatches(toolbar)).toEqual([]));
    }
  },
});
