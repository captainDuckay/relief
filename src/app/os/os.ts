import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  MenuBarSelection,
  MenuItem,
  ReliefClipboardViewer,
  ReliefContextMenu,
  ReliefDesktop,
  ReliefDock,
  ReliefDragLayer,
  ReliefIcon,
  ReliefMenu,
  ReliefMenuBar,
  ReliefNotifications,
  ReliefSurface,
} from '../../lib/relief';
import { DOCK_ENTRIES } from './apps/constants';
import { dockItems } from './apps/functions';
import { Calculator } from './calculator/calculator';
import { DesktopCommands } from './commands/desktop-commands';
import { CommandId } from './commands/types';
import { ControlCentre } from './control-centre/control-centre';
import { DesktopIcons } from './desktop-icons/desktop-icons';
import { DesktopWindow } from './desktop-window/desktop-window';
import { Documents } from './documents/documents';
import { FileSystem } from './files/file-system';
import { Finder } from './finder/finder';
import { Launcher } from './launcher/launcher';
import { NoteDocument } from './note-pad/note-document';
import { NotePad } from './note-pad/note-pad';
import { NotificationQueue } from './notifications/notification-queue';
import { DesktopPreferences } from './preferences/desktop-preferences';
import { ReadMe } from './read-me/read-me';
import { DesktopSession } from './session/desktop-session';
import { SystemDialogs } from './system-dialogs/system-dialogs';
import { SystemSettings } from './system-settings/system-settings';
import { Wallpaper } from './wallpaper/wallpaper';

@Component({
  selector: 'app-os',
  imports: [
    ReliefSurface,
    ReliefMenuBar,
    ReliefMenu,
    ReliefIcon,
    ReliefDesktop,
    ReliefContextMenu,
    ReliefNotifications,
    ReliefDock,
    ReliefDragLayer,
    ReliefClipboardViewer,
    ControlCentre,
    Wallpaper,
    DesktopIcons,
    DesktopWindow,
    Finder,
    Documents,
    ReadMe,
    NotePad,
    Calculator,
    SystemSettings,
    SystemDialogs,
  ],
  providers: [
    DesktopSession,
    FileSystem,
    NoteDocument,
    NotificationQueue,
    DesktopPreferences,
    Launcher,
    DesktopCommands,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './os.html',
  styleUrl: './os.css',
})
export class Os {
  protected readonly _session = inject(DesktopSession);
  protected readonly _preferences = inject(DesktopPreferences);
  protected readonly _notifications = inject(NotificationQueue);
  protected readonly _commands = inject(DesktopCommands);
  readonly #files = inject(FileSystem);
  readonly #launcher = inject(Launcher);

  protected readonly _selectedIcon = signal('');
  protected readonly _dock = computed(() =>
    dockItems(DOCK_ENTRIES, this._session.windows(), this.#files.trashFull()),
  );

  protected _onMenu({ item }: MenuBarSelection): void {
    this._run(item);
  }

  protected _run(item: MenuItem): void {
    this._commands.run(item.value as CommandId);
  }

  protected _launch(id: string): void {
    this.#launcher.launch(id);
  }
}
