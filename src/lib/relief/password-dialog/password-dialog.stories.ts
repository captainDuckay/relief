import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { ReliefPasswordDialog } from './password-dialog';

const onSubmitted = fn();
const onCancelled = fn();

interface Asking {
  error: string;
  checking: boolean;
  open: boolean;
}

const meta = preview.meta({
  beforeEach: () => {
    onSubmitted.mockClear();
    onCancelled.mockClear();
  },
  component: ReliefPasswordDialog,
  decorators: [moduleMetadata({ imports: [ReliefPasswordDialog, ReliefButton] })],
  parameters: { reliefBare: true },
  args: {
    title: 'Install the updates?',
    message: 'Type your password to let Software Update change this computer.',
    detail: '12 packages, 86 MB.',
    confirmLabel: 'Install',
  },
  render: (args) => ({
    props: {
      ...args,
      open: false,
      error: '',
      checking: false,
      onCancelled,
      check(this: Asking, password: string) {
        onSubmitted(password);
        this.checking = false;
        if (password === 'tiles') this.open = false;
        else this.error = 'Wrong password.';
      },
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button label="Install" (click)="open = true"></button>
      </div>
      <rl-password-dialog [title]="title" [message]="message" [detail]="detail" [confirmLabel]="confirmLabel" [error]="error" [checking]="checking" [(open)]="open" (submitted)="check($event)" (cancelled)="onCancelled()" />`,
  }),
});

/** A wrong password says so and clears the field; the right one goes on. */
export const Asking = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Install' }));
    await canvas.findByRole('button', { name: 'Cancel' });
    const field = canvas.getByLabelText('Password');
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.type(field, 'pixels{Enter}');
    await waitFor(() => expect(canvas.getByText('Wrong password.')).toBeInTheDocument());
    await expect(field).toHaveValue('');
    await expect(field).toHaveFocus();
    await userEvent.type(field, 'tiles{Enter}');
    await expect(onSubmitted).toHaveBeenLastCalledWith('tiles');
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
    await expect(onCancelled).not.toHaveBeenCalled();
  },
});

export const Cancelled = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Install' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    await expect(onCancelled).toHaveBeenCalledOnce();
    await expect(onSubmitted).not.toHaveBeenCalled();
  },
});

/** While the password is being checked nothing can be changed. */
export const Checking = meta.story({
  render: () => ({
    template: `<rl-password-dialog [open]="true" checking title="Join Moonlight?" message="Moonlight is protected." confirmLabel="Join" />`,
  }),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Checking…' })).toBeDisabled();
    await expect(canvas.getByLabelText('Password')).toBeDisabled();
  },
});

/** Anyone who looks after the computer will do, and says whose password it is. */
export const WhoseIsIt = meta.story({
  render: () => ({
    props: {
      onSubmitted,
      person: '',
      people: [
        { id: 'ada', name: 'Ada Lovelace' },
        { id: 'charles', name: 'Charles Babbage' },
      ],
    },
    template: `<rl-password-dialog [open]="true" title="Install the updates?" message="They change this computer for everyone." confirmLabel="Install" [people]="people" [(person)]="person" (submitted)="onSubmitted(person, $event)" />`,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Ada Lovelace' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Charles Babbage' }));
    const field = canvas.getByLabelText('Password');
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.type(field, 'engine{Enter}');
    await expect(onSubmitted).toHaveBeenCalledWith('charles', 'engine');
  },
});

/** Networks at work know people by a name of their own. */
export const NameToo = meta.story({
  render: () => ({
    props: { onSubmitted, name: '' },
    template: `<rl-password-dialog [open]="true" title="Join Office?" message="This network asks who you are." confirmLabel="Join" nameLabel="User name" [(name)]="name" (submitted)="onSubmitted(name, $event)" />`,
  }),
  play: async ({ canvas, userEvent }) => {
    const name = await canvas.findByLabelText('User name');
    await waitFor(() => expect(name).toHaveFocus());
    await userEvent.type(canvas.getByLabelText('Password'), 'tiles');
    await expect(canvas.getByRole('button', { name: 'Join' })).toBeDisabled();
    await userEvent.type(name, 'ada');
    await userEvent.click(canvas.getByRole('button', { name: 'Join' }));
    await expect(onSubmitted).toHaveBeenCalledWith('ada', 'tiles');
  },
});
