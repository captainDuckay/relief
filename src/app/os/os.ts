import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  MenuBarSelection,
  MenuItem,
  ReliefBattery,
  ReliefClipboardViewer,
  ReliefContextMenu,
  ReliefDesktop,
  ReliefDock,
  ReliefDragLayer,
  ReliefIcon,
  ReliefMenu,
  ReliefMenuBar,
  ReliefMenuBarButton,
  ReliefNotifications,
  ReliefSignal,
  ReliefSurface,
} from '../../lib/relief';
import { DOCK_ENTRIES } from './apps/constants';
import { dockItems } from './apps/functions';
import { Calculator } from './calculator/calculator';
import { CaptureTools } from './capture/capture';
import { CaptureMark } from './capture/capture-mark/capture-mark';
import { ScreenCapture } from './capture/screen-capture';
import { ClockCentre } from './clock-centre/clock-centre';
import { DesktopCommands } from './commands/desktop-commands';
import { CommandId } from './commands/types';
import { ControlCentre } from './control-centre/control-centre';
import { DesktopIcons } from './desktop-icons/desktop-icons';
import { DesktopWindow } from './desktop-window/desktop-window';
import { Documents } from './documents/documents';
import { FileSystem } from './files/file-system';
import { Finder } from './finder/finder';
import { DarkScreen } from './idle-watch/dark-screen';
import { IdleWatch } from './idle-watch/idle-watch';
import { InputMethodList } from './input-method/input-method';
import { Launcher } from './launcher/launcher';
import { LayoutMenu } from './layout-menu/layout-menu';
import { LevelKeys } from './level-keys/level-keys';
import { provideDemoMachine } from './machine/demo/provide-demo-machine';
import { connectedNetwork } from './machine/functions';
import { Network, Power, Programs, Tray } from './machine/machine';
import { NetworkNotices } from './network-settings/network-notices';
import { NoteDocument } from './note-pad/note-document';
import { NotePad } from './note-pad/note-pad';
import { NotificationHistory } from './notifications/notification-history';
import { NotificationQueue } from './notifications/notification-queue';
import { KeyChoices } from './preferences/key-choices';
import { DesktopPreferences } from './preferences/desktop-preferences';
import { ProgramWindow } from './program-window/program-window';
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
    ReliefMenuBarButton,
    ReliefMenu,
    ReliefIcon,
    ReliefDesktop,
    ReliefContextMenu,
    ReliefNotifications,
    ReliefDock,
    ReliefDragLayer,
    ReliefClipboardViewer,
    ReliefBattery,
    ReliefSignal,
    LevelKeys,
    InputMethodList,
    ClockCentre,
    LayoutMenu,
    DarkScreen,
    ProgramWindow,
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
    CaptureTools,
    CaptureMark,
  ],
  providers: [
    provideDemoMachine(),
    DesktopSession,
    FileSystem,
    NoteDocument,
    NotificationQueue,
    NotificationHistory,
    IdleWatch,
    NetworkNotices,
    DesktopPreferences,
    KeyChoices,
    Launcher,
    ScreenCapture,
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
  protected readonly _power = inject(Power);
  protected readonly _network = inject(Network);
  protected readonly _tray = inject(Tray);
  readonly #tellsOfNetworks = inject(NetworkNotices);
  readonly #programs = inject(Programs);
  readonly #files = inject(FileSystem);
  readonly #launcher = inject(Launcher);

  protected readonly _selectedIcon = signal('');
  protected readonly _dock = computed(() =>
    dockItems(
      DOCK_ENTRIES,
      this._session.windows(),
      this.#files.trashFull(),
      this.#programs.installed(),
      this._session.openPrograms(),
    ),
  );
  protected readonly _joined = computed(() => connectedNetwork(this._network.networks()));
  protected readonly _notes = computed(() => {
    const notes = this._notifications.items();
    return this._preferences.quiet() ? notes.filter(({ urgent }) => urgent) : notes;
  });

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
