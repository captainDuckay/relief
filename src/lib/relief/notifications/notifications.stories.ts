import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { paperMismatches } from '../../../stories/paper';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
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

const onActed = fn();
const onDismissed = fn();

/** From another program: its own icon, and something to do about it. */
export const WithActions = meta.story({
  beforeEach: () => onActed.mockClear(),
  render: () => ({
    props: {
      onActed,
      items: [
        {
          id: 'song',
          title: 'Moon River',
          body: 'From the kitchen, at a low volume.',
          picture: PROGRAM_PICTURES.music,
          time: 'now',
          actions: [
            { id: 'pause', label: 'Pause' },
            { id: 'next', label: 'Next' },
          ],
        },
        { id: 'saved', title: 'Saved', body: 'Minutes is in Documents.', icon: 'document' },
      ],
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 10); display: flex; justify-content: flex-end">
        <section rl-notifications [items]="items" [timeout]="0" (acted)="onActed($event)"></section>
      </div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await expect(onActed).toHaveBeenCalledWith({ id: 'song', action: 'next' });
  },
});

/** It stays when the others have gone. */
export const Urgent = meta.story({
  beforeEach: () => onDismissed.mockClear(),
  render: () => ({
    props: {
      onDismissed,
      items: [
        {
          id: 'battery',
          title: 'Low battery',
          body: '6 minutes left. Plug the computer in.',
          icon: 'plug',
          urgent: true,
        },
        { id: 'saved', title: 'Saved', body: 'Minutes is in Documents.', icon: 'document' },
      ],
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 10); display: flex; justify-content: flex-end">
        <section rl-notifications [items]="items" [timeout]="0.2" (dismissed)="onDismissed($event)"></section>
      </div>`,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Low battery');
    await waitFor(() => expect(onDismissed).toHaveBeenCalledWith('saved'));
    await expect(onDismissed).not.toHaveBeenCalledWith('battery');
  },
});

const onOpened = fn();

/** Pressing the card shows the message; its close box and buttons still do their own thing. */
export const Opens = meta.story({
  beforeEach: () => {
    onOpened.mockClear();
    onDismissed.mockClear();
  },
  render: () => ({
    props: {
      onOpened,
      onDismissed,
      items: [
        {
          id: 'mail',
          title: 'Charles',
          body: 'The engine runs. Come and see it turn.',
          picture: PROGRAM_PICTURES.browser,
          opens: true,
          seconds: 0,
          actions: [{ id: 'later', label: 'Later' }],
        },
      ],
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 10); display: flex; justify-content: flex-end">
        <section rl-notifications [items]="items" [timeout]="0.2" (opened)="onOpened($event)" (dismissed)="onDismissed($event)"></section>
      </div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Later' }));
    await expect(onOpened).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Open Charles' }));
    await expect(onOpened).toHaveBeenCalledWith('mail');
    await new Promise((done) => setTimeout(done, 400));
    await expect(onDismissed).not.toHaveBeenCalled();
  },
});
