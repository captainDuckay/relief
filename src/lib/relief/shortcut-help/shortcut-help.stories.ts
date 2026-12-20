import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { ReliefShortcutScope } from '../shortcuts/shortcut-scope';
import { ReliefShortcuts } from '../shortcuts/shortcuts';
import { ReliefText } from '../text/text';
import { ReliefShortcutHelp } from './shortcut-help';

/** A desktop's worth of shortcuts: some global, some only while Notes is in front. */
@Component({
  selector: 'sb-shortcut-demo',
  imports: [ReliefShortcutHelp, ReliefShortcutScope, ReliefButton, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: grid; gap: calc(var(--rl-u) * 6); justify-items: start">
      <rl-text [text]="'Press ? for the shortcuts. Last: ' + _last()" />
      <div rlShortcutScope="notes" style="display: flex; gap: calc(var(--rl-u) * 4)">
        <button rl-button label="Focus Notes"></button>
      </div>
      <button rl-button variant="filled" label="Show shortcuts" (click)="_open.set(true)"></button>
      <rl-shortcut-help [(open)]="_open" />
    </div>
  `,
})
class ShortcutDemo {
  protected readonly _open = signal(false);
  protected readonly _last = signal('nothing');
  readonly #shortcuts = inject(ReliefShortcuts);

  readonly #setup = (() => {
    this.#shortcuts.platform.set('mac');
    this.#shortcuts.activeScope.set(null);
    const run = (what: string) => () => this._last.set(what);
    inject(DestroyRef).onDestroy(
      this.#shortcuts.register(
        { id: 'new', keys: 'mod+n', label: 'New Folder', group: 'File', run: run('New Folder') },
        { id: 'open', keys: 'mod+o', label: 'Open', group: 'File', run: run('Open') },
        { id: 'close', keys: 'mod+w', label: 'Close Window', group: 'File', run: run('Close') },
        { id: 'undo', keys: 'mod+z', label: 'Undo', group: 'Edit', run: run('Undo') },
        { id: 'redo', keys: 'mod+shift+z', label: 'Redo', group: 'Edit', run: run('Redo') },
        { id: 'find', keys: 'mod+f', label: 'Find', group: 'Edit', run: run('Find') },
        {
          id: 'bold',
          keys: 'mod+b',
          label: 'Bold',
          group: 'Notes',
          scope: 'notes',
          run: run('Bold'),
        },
        {
          id: 'up',
          keys: 'ctrl+alt+arrowup',
          label: 'Move line up',
          group: 'Notes',
          scope: 'notes',
          run: run('Move line up'),
        },
      ),
    );
    return true;
  })();
}

const meta = preview.meta({
  component: ReliefShortcutHelp,
  decorators: [moduleMetadata({ imports: [ShortcutDemo] })],
  render: () => ({ template: `<sb-shortcut-demo />` }),
});

/** ? opens the list; a registered combination runs its action; Escape closes. */
export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: 'Show shortcuts' }).focus();
    await userEvent.keyboard('{Meta>}n{/Meta}');
    await waitFor(() => expect(canvas.getByText(/Last: New Folder/)).toBeInTheDocument());
    await userEvent.keyboard('?');
    const dialog = await canvas.findByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(dialog).toHaveTextContent('Redo');
    await expect(dialog).toHaveTextContent('Shift Command Z');
    await expect(dialog).not.toHaveTextContent('Bold');
    const done = await canvas.findByRole('button', { name: 'Done' });
    await waitFor(async () => {
      done.focus();
      await expect(done).toHaveFocus();
    });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
});

/** With Notes in front, its own shortcuts join the list and fire. */
export const Scoped = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Focus Notes' }));
    await userEvent.keyboard('{Meta>}b{/Meta}');
    await waitFor(() => expect(canvas.getByText(/Last: Bold/)).toBeInTheDocument());
    await userEvent.click(canvas.getByRole('button', { name: 'Show shortcuts' }));
    const dialog = await canvas.findByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(dialog).toHaveTextContent('Move line up');
    await expect(dialog).toHaveTextContent('Control Option Up arrow');
  },
});
