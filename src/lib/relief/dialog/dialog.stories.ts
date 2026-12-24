import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import {
  SMALL_SCREEN,
  expectOnScreen,
  expectReachable,
  resizeScreen,
} from '../../../stories/small-screen';
import { ReliefButton } from '../button/button';
import { ReliefText } from '../text/text';
import { ReliefTextField } from '../text-field/text-field';
import { ReliefDialog } from './dialog';

const meta = preview.meta({
  title: 'Dialog',
  component: ReliefDialog,
  decorators: [
    moduleMetadata({ imports: [ReliefDialog, ReliefButton, ReliefText, ReliefTextField] }),
  ],
  parameters: { reliefBare: true },
  render: (args) => ({
    props: { ...args, open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="filled" label="Open dialog" (click)="open = true"></button>
      </div>
      <dialog rl-dialog title="Discard changes?" [width]="180" [(open)]="open">
        <rl-text text="The plane will forget what you drew since it was saved." [maxWidth]="150" />
        <div rl-dialog-actions>
          <button rl-button variant="text" label="Keep" (click)="open = false"></button>
          <button rl-button variant="filled" label="Discard" (click)="open = false"></button>
        </div>
      </dialog>
    `,
  }),
});

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open dialog' }));
    await expect(canvas.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
  },
});

/** The browser reports that a dialog closed a little later, when it can be open again already. */
export const OpenedAgainAtOnce = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open dialog' }));
    const dialog = canvas.getByRole<HTMLDialogElement>('dialog', { name: 'Discard changes?' });
    const reported = new Promise((resolve) =>
      dialog.addEventListener('close', resolve, { once: true }),
    );
    dialog.close();
    dialog.showModal();
    await reported;
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expect(dialog.open).toBe(true);
    await userEvent.click(await canvas.findByRole('button', { name: 'Keep' }));
    await waitFor(() => expect(dialog.open).toBe(false));
  },
});

export const Fullscreen = meta.story({
  render: (args) => ({
    props: { ...args, open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="filled" icon="document" label="New plane" (click)="open = true"></button>
      </div>
      <dialog rl-dialog title="New plane" fullscreen [(open)]="open">
        <rl-text text="Name it, choose its hue, and it will be on your desk." fill />
        <rl-text-field label="Name" [width]="0" value="Moonrise" />
        <rl-text-field label="Note" [width]="0" />
        <div rl-dialog-actions>
          <button rl-button variant="filled" label="Save" (click)="open = false"></button>
        </div>
      </dialog>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'New plane' }));
    await expect(canvas.getByRole('dialog', { name: 'New plane' })).toBeVisible();
    // The content appears once the frame has assembled.
    const close = await waitFor(() => canvas.getByRole('button', { name: 'Close' }));
    await userEvent.click(close);
    await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'New plane' })).toBeNull());
  },
});

const terms = [
  'Every plane has one hue, and every tile on it is a darker shade of that hue.',
  'A tile is never half drawn. It is on the plane or it is not.',
  'Tiles land on whole pixels, so a shape stays sharp at any size.',
  'Light comes from above, and a shadow falls a third of a tile down.',
  'Motion goes a tile at a time, along the grid.',
  'Words are few and plainly set.',
];

/** Too tall for the screen: the title and the actions stay, and the terms between them scroll. */
export const SmallScreen = meta.story({
  ...SMALL_SCREEN,
  render: (args) => ({
    props: { ...args, terms, open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="filled" label="Read the terms" (click)="open = true"></button>
      </div>
      <dialog rl-dialog title="Terms of the plane" [(open)]="open">
        @for (term of terms; track term) {
          <rl-text [text]="term" fill />
        }
        <rl-text-field label="Signed" [width]="0" />
        <div rl-dialog-actions>
          <button rl-button variant="text" label="Decline" (click)="open = false"></button>
          <button rl-button variant="filled" label="Accept" (click)="open = false"></button>
        </div>
      </dialog>
    `,
  }),
  play: async ({ canvas, userEvent, step }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Read the terms' }));
    const accept = await canvas.findByRole('button', { name: 'Accept' });
    const title = canvas.getByRole('heading', { name: 'Terms of the plane' });
    const field = canvas.getByLabelText('Signed');

    await step('The title and the actions are on the screen', async () => {
      await expectOnScreen(title, accept);
    });

    await step('Tab reaches the terms, the field and the actions', async () => {
      const scroller = await waitFor(() =>
        canvas.getByLabelText('Terms of the plane', { selector: '[tabindex="0"]' }),
      );
      scroller.focus();
      await userEvent.tab();
      await expect(field).toHaveFocus();
      await expectOnScreen(title, field, accept);
      await userEvent.tab();
      await expect(canvas.getByRole('button', { name: 'Decline' })).toHaveFocus();
    });

    await step('A smaller screen while it is open', async () => {
      if (!resizeScreen(400, 560)) return;
      await expectOnScreen(title, accept);
      await expectReachable(canvas.getByText(terms[0]).parentElement!);
      await expectReachable(field);
      await expectOnScreen(title, accept);
    });

    await step('A screen with room for all of it has no scroll bar', async () => {
      if (!resizeScreen(1100, 1400)) return;
      await waitFor(() =>
        expect(
          canvas.queryByLabelText('Terms of the plane', { selector: '[tabindex="0"]' }),
        ).toBeNull(),
      );
      await expectOnScreen(title, field, accept);
      resizeScreen(1100, 640);
      await expectOnScreen(title, accept);
    });
  },
});

/** The same for a whole-screen dialog, whose actions are along the top. */
export const SmallScreenFullscreen = meta.story({
  ...SMALL_SCREEN,
  render: (args) => ({
    props: { ...args, terms, open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="filled" label="New plane" (click)="open = true"></button>
      </div>
      <dialog rl-dialog title="New plane" fullscreen [(open)]="open">
        @for (term of terms; track term) {
          <rl-text [text]="term" fill />
        }
        <rl-text-field label="Name" [width]="0" value="Moonrise" />
        <div rl-dialog-actions>
          <button rl-button variant="filled" label="Save" (click)="open = false"></button>
        </div>
      </dialog>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'New plane' }));
    const save = await canvas.findByRole('button', { name: 'Save' });
    const title = canvas.getByRole('heading', { name: 'New plane' });
    await expectReachable(canvas.getByLabelText('Name'));
    await expectOnScreen(title, save, canvas.getByRole('button', { name: 'Close' }));
  },
});

/** Something wider than the screen scrolls sideways, under a title that wraps. */
export const NarrowScreen = meta.story({
  ...SMALL_SCREEN,
  play: async ({ canvas, userEvent }) => {
    resizeScreen(400, 640);
    await userEvent.click(canvas.getByRole('button', { name: 'Open dialog' }));
    const discard = await canvas.findByRole('button', { name: 'Discard' });
    const title = canvas.getByRole('heading', { name: 'Discard changes?' });
    await expectOnScreen(title, canvas.getByRole('button', { name: 'Keep' }), discard);
    const text = canvas.getByText(/The plane will forget/);
    const scroller = text.closest<HTMLElement>('.viewport')!;
    if (innerWidth > 400) return;
    await waitFor(() => expect(scroller).toHaveAttribute('tabindex', '0'));
    scroller.scrollLeft = scroller.scrollWidth;
    const end = text.parentElement!.querySelector('rl-tiles')!.getBoundingClientRect().right;
    await expect(end).toBeLessThanOrEqual(scroller.getBoundingClientRect().right + 1);
  },
});
