import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { ReliefClipboard, ReliefShortcuts } from '../../../lib/relief';
import { appDefinition } from '../apps/functions';
import { AppId } from '../apps/types';
import { HD_ID, TRASH_ID } from '../files/constants';
import { FileSystem } from '../files/file-system';
import { clipboardItem, fileInfo } from '../files/functions';
import { DesktopFile } from '../files/models';
import { KeyChoices } from '../preferences/key-choices';
import { NotificationQueue } from '../notifications/notification-queue';
import { DesktopSession } from '../session/desktop-session';
import {
  COMMANDS,
  DESKTOP_CONTEXT_SLOTS,
  FILE_CONTEXT_SLOTS,
  MENU_LAYOUT,
  USER_MENU_SLOTS,
} from './constants';
import { logOutLabel, menuBar, menuItems } from './functions';
import { ProvidedCommand, CommandDefinition, CommandHandler, CommandView } from './models';
import { CommandId } from './types';

const definitions = new Map(COMMANDS.map((command) => [command.id, command]));

function definition(id: CommandId): CommandDefinition {
  const command = definitions.get(id);
  if (!command) throw new Error(`No command called ${id}`);
  return command;
}

@Injectable()
export class DesktopCommands {
  readonly #shortcuts = inject(ReliefShortcuts);
  readonly #clipboard = inject(ReliefClipboard);
  readonly #session = inject(DesktopSession);
  readonly #files = inject(FileSystem);
  readonly #notifications = inject(NotificationQueue);
  readonly #keys = inject(KeyChoices);
  readonly #provided = signal<ReadonlyMap<CommandId, ProvidedCommand>>(new Map());

  readonly #view: CommandView = {
    label: (id) =>
      id === 'log-out' ? logOutLabel(this.#session.userFirstName()) : definition(id).label,
    shortcut: (id) => {
      const keys = this.#keys.keys().get(id) ?? definition(id).shownKeys;
      return keys ? this.#shortcuts.format(keys) : '';
    },
    icon: (id) => definition(id).icon,
    enabled: (id) => this.isEnabled(id),
  };

  readonly menus = computed(() => menuBar(MENU_LAYOUT, this.#view));
  readonly fileMenu = computed(() => menuItems(FILE_CONTEXT_SLOTS, this.#view));
  readonly desktopMenu = computed(() => menuItems(DESKTOP_CONTEXT_SLOTS, this.#view));
  readonly userMenu = computed(() => menuItems(USER_MENU_SLOTS, this.#view));

  readonly #activeScope = effect(() =>
    this.#shortcuts.activeScope.set(this.#session.locked() ? null : this.#session.front()),
  );

  readonly #desktopCommands = inject(DestroyRef).onDestroy(this.#provideDesktopCommands());

  /** The keys follow what the person chose for them. */
  readonly #shortcutsFollowKeys = effect((onCleanup) => {
    const keys = this.#keys.keys();
    const shortcuts = [...this.#provided()].flatMap(([id, { scope }]) => {
      const chosen = keys.get(id);
      if (!chosen) return [];
      const { label, group, allowInInputs } = definition(id);
      return [{ id, keys: chosen, label, group, scope, allowInInputs, run: () => this.run(id) }];
    });
    onCleanup(this.#shortcuts.register(...shortcuts));
  });

  provide(id: CommandId, handler: CommandHandler, scope?: AppId): () => void {
    this.#provided.update((all) => {
      const others = [...all].filter(([known]) => known !== id);
      return new Map([...others, [id, { handler, scope }]]);
    });
    return () =>
      this.#provided.update((all) =>
        all.get(id)?.handler === handler
          ? new Map([...all].filter(([known]) => known !== id))
          : all,
      );
  }

  isEnabled(id: CommandId): boolean {
    const handler = this.#provided().get(id)?.handler;
    return !!handler && (handler.enabled?.() ?? true);
  }

  run(id: CommandId): void {
    if (this.#session.locked() || !this.isEnabled(id)) return;
    this.#provided().get(id)?.handler.run();
  }

  moveFile(id: string, folder: string): void {
    const file = this.#files.find(id);
    if (!file || !this.#files.move(id, folder)) return;
    const [title, icon] =
      folder === TRASH_ID ? (['Moved to Trash', 'trash'] as const) : (['Moved', 'folder'] as const);
    this.#notifications.notify(title, `${file.name} is in ${this.#files.nameOf(folder)}.`, icon);
  }

  #provideDesktopCommands(): () => void {
    const session = this.#session;
    const files = this.#files;
    const clipboard = this.#clipboard;
    const selected = () => files.selectedFile();
    const outsideTrash = () => !!selected() && !files.showingTrash();
    const hasWindow = () => session.front() !== null;
    const removals = [
      this.provide('new-folder', { run: () => this.#newFolder() }),
      this.provide('open', { run: () => session.showFileDialog('open') }),
      this.provide('close', {
        enabled: hasWindow,
        run: () => session.close(session.front()!),
      }),
      this.provide('info', {
        enabled: () => !!selected(),
        run: () => this.#info(selected()!),
      }),
      this.provide('trash', {
        enabled: outsideTrash,
        run: () => this.moveFile(selected()!.id, TRASH_ID),
      }),
      this.provide('cut', {
        enabled: outsideTrash,
        run: () => clipboard.cut([clipboardItem(selected()!)], files.folder()),
      }),
      this.provide('copy', {
        enabled: () => !!selected(),
        run: () => clipboard.copy([clipboardItem(selected()!)], files.folder()),
      }),
      this.provide('paste', {
        enabled: () => !clipboard.isEmpty() && !files.showingTrash(),
        run: () => this.#paste(),
      }),
      this.provide('show-clipboard', { run: () => session.open('clipboard') }),
      this.provide('empty-trash', { run: () => this.#askToEmptyTrash() }),
      this.provide('settings', { run: () => session.open('settings') }),
      this.provide('applications', { run: () => session.applications.set(true) }),
      this.provide('all-windows', { run: () => session.allWindows.set(true) }),
      this.provide('fill', {
        enabled: hasWindow,
        run: () => session.place(session.front()!, 'full'),
      }),
      this.provide('left-half', {
        enabled: hasWindow,
        run: () => session.place(session.front()!, 'left'),
      }),
      this.provide('right-half', {
        enabled: hasWindow,
        run: () => session.place(session.front()!, 'right'),
      }),
      this.provide('minimize', {
        enabled: () => this.#canMinimize(),
        run: () => session.minimize(session.front()!),
      }),
      this.provide('shut-down', { run: () => session.powerDialog.set(true) }),
      this.provide('lock', { run: () => session.lock() }),
      this.provide('log-out', { run: () => session.logOut() }),
      this.provide('about', { run: () => session.open('readme') }),
      this.provide('shortcuts', { run: () => session.shortcutHelp.set(true) }),
    ];
    return () => removals.forEach((remove) => remove());
  }

  #canMinimize(): boolean {
    const front = this.#session.front();
    if (!front) return false;
    return front.startsWith('program-') || appDefinition(front as AppId).minimizable;
  }

  #newFolder(): void {
    const parent = this.#files.showingTrash() ? HD_ID : this.#files.folder();
    const folder = this.#files.newFolder(parent);
    this.#files.show(parent, folder.id);
    this.#session.open('finder');
    this.#notifications.notify(
      'New folder',
      `${folder.name} is in ${this.#files.nameOf(parent)}.`,
      'folder',
    );
  }

  #info(file: DesktopFile): void {
    this.#notifications.notify(file.name, fileInfo(this.#files.files(), file), file.icon);
  }

  #paste(): void {
    const contents = this.#clipboard.paste();
    if (!contents) return;
    const folder = this.#files.folder();
    const pasted = contents.items.map((item) => {
      const file = item.data as DesktopFile;
      if (contents.mode === 'copy') return this.#files.copy(file.id, folder);
      return this.#files.move(file.id, folder) || file.parent === folder
        ? this.#files.find(file.id)
        : null;
    });
    const last = pasted.filter((file) => !!file).at(-1);
    if (!last) return;
    this.#files.show(folder, last.id);
    this.#notifications.notify(
      'Pasted',
      `${last.name} is in ${this.#files.nameOf(folder)}.`,
      'document',
    );
  }

  #askToEmptyTrash(): void {
    if (this.#files.trashFull()) this.#session.emptyTrashAlert.set(true);
    else this.#notifications.notify('Trash', 'The Trash is already empty.', 'trash');
  }
}
