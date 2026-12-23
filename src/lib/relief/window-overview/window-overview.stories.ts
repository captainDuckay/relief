import { signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
import { ReliefButton } from '../button/button';
import { OverviewWindow } from './models';
import { ReliefWindowOverview } from './window-overview';

const onChosen = fn();

const windows: OverviewWindow[] = [
  {
    id: 'web',
    label: 'How to lay tiles that last - Web',
    icon: 'app',
    picture: PROGRAM_PICTURES.browser,
    keywords: ['Web'],
  },
  { id: 'notes', label: 'Note Pad', icon: 'document' },
  { id: 'music', label: 'Music', icon: 'app', picture: PROGRAM_PICTURES.music },
  { id: 'finder', label: 'Relief HD', icon: 'folder' },
  { id: 'photos', label: 'Summer - Photos', icon: 'app', picture: PROGRAM_PICTURES.photos },
];

const overview = (open: readonly OverviewWindow[]) => () => {
  const shown = signal(open);
  return {
    props: {
      shown,
      onChosen,
      open: false,
      close: (id: string) => shown.update((all) => all.filter((window) => window.id !== id)),
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button label="All Windows" (click)="open = true"></button>
      </div>
      <rl-window-overview
        [windows]="shown()"
        [(open)]="open"
        (chosen)="onChosen($event.id)"
        (closed)="close($event.id)"
      />`,
  };
};

const meta = preview.meta({
  beforeEach: () => {
    onChosen.mockClear();
  },
  component: ReliefWindowOverview,
  decorators: [moduleMetadata({ imports: [ReliefWindowOverview, ReliefButton] })],
  parameters: { reliefBare: true },
  render: overview(windows),
});

/** Type a few letters and press Enter to go to the window. */
export const Search = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'All Windows' }));
    const field = await canvas.findByLabelText('Search windows');
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.type(field, 'summer');
    await expect(canvas.queryByRole('button', { name: 'Music' })).toBeNull();
    await userEvent.keyboard('{Enter}');
    await expect(onChosen).toHaveBeenCalledWith('photos');
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
});

/** The arrow keys walk the cards; Delete closes a window and stays in place. */
export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'All Windows' }));
    const field = await canvas.findByLabelText('Search windows');
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Note Pad' })).toHaveFocus();
    await userEvent.keyboard('{Delete}');
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Note Pad' })).toBeNull());
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Music' })).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await expect(onChosen).toHaveBeenCalledWith('music');
  },
});

/** The box in the corner of a card closes its window. */
export const Closing = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'All Windows' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Close Music' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Music' })).toBeNull());
    await expect(canvasElement.querySelectorAll('[data-surface-preview]')).toHaveLength(4);
  },
});

export const NoWindows = meta.story({
  render: overview([]),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'All Windows' }));
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent('No windows are open.'),
    );
  },
});
