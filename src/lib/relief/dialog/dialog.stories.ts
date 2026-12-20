import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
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
