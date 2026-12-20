import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { ReliefAlert } from './alert';

const meta = preview.meta({
  title: 'Alert',
  component: ReliefAlert,
  decorators: [moduleMetadata({ imports: [ReliefAlert, ReliefButton] })],
  parameters: { reliefBare: true },
  render: () => ({
    props: { open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button icon="trash" label="Empty Trash…" (click)="open = true"></button>
      </div>
      <rl-alert kind="caution" title="Empty the Trash?" message="The Trash holds 3 items, 1.2 MB." detail="This cannot be undone." [(open)]="open">
        <button rl-alert-actions rl-button variant="text" label="Cancel" (click)="open = false"></button>
        <button rl-alert-actions rl-button variant="filled" label="Empty Trash" (click)="open = false"></button>
      </rl-alert>`,
  }),
});

export const Caution = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Empty Trash…' }));
    const dialog = canvas.getByRole('dialog', { name: 'Empty the Trash?' });
    await expect(dialog).toBeVisible();
    // The content fades in with the dialog, so wait for it.
    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
});
