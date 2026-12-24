import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { paperMismatches } from '../../../stories/paper';
import { ReliefSurface } from '../surface/surface';
import { ReliefNotifications } from './notifications';

const meta = preview.meta({
  title: 'Notifications',
  component: ReliefNotifications,
  decorators: [moduleMetadata({ imports: [ReliefNotifications, ReliefSurface] })],
  render: () => ({
    props: {
      items: [
        { id: 'a', title: 'Alarm Clock', body: 'Wake up. It is 7.30.', icon: 'clock', time: 'now' },
        {
          id: 'b',
          title: 'Trash emptied',
          body: '3 items are gone for good.',
          icon: 'trash',
          time: '2m',
        },
      ],
      dismiss(this: { items: { id: string }[] }, id: string) {
        this.items = this.items.filter((n) => n.id !== id);
      },
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 10); display: flex; justify-content: flex-end">
        <section rl-notifications [items]="items" [timeout]="0" (dismissed)="dismiss($event)"></section>
      </div>`,
  }),
});

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Alarm Clock');
    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss Trash emptied' }));
    await waitFor(() => expect(canvas.getByRole('status')).not.toHaveTextContent('Trash emptied'));
  },
});

/** Over a pale plane: a card's paper stops where its round outline and hard shadow do. */
export const PaperFollowsOutline = meta.story({
  render: () => ({
    props: {
      items: [{ id: 'a', title: 'Alarm Clock', body: 'Wake up. It is 7.30.', icon: 'clock' }],
    },
    template: `
      <div style="position: relative; padding: calc(var(--rl-u) * 10)">
        <rl-surface tone="pale" style="position: absolute; inset: 0" />
        <section rl-notifications [items]="items" [timeout]="0"></section>
      </div>`,
  }),
  play: async ({ canvas }) => {
    const card = canvas.getByRole('listitem');
    await waitFor(() => expect(paperMismatches(card)).toEqual([]));
  },
});

/** Text beyond the second line is cut with an ellipsis, and still announced in full. */
export const LongText = meta.story({
  render: () => ({
    props: {
      items: [
        {
          id: 'a',
          title: 'Saved',
          body: 'Minutes of the meeting in May is in Documents, next to the budget for 2026.',
          icon: 'document',
        },
        {
          id: 'b',
          title: 'Photographs from the coast are ready',
          body: 'All 86 of them.',
          icon: 'folder',
          time: '2m',
        },
      ],
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 10); display: flex; justify-content: flex-end">
        <section rl-notifications [items]="items" [timeout]="0"></section>
      </div>`,
  }),
  play: async ({ canvas }) => {
    const status = canvas.getByRole('status');
    await expect(status).toHaveTextContent('next to the budget for 2026.');
    await expect(status).toHaveTextContent('Photographs from the coast are ready');
  },
});
