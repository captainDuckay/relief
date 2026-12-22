/* oxlint-disable */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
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
} from '../../../src/lib/relief';
import { Calculator } from '../../../src/app/os/calculator/calculator';
import { DesktopCommands } from '../../../src/app/os/commands/desktop-commands';
import { ControlCentre } from '../../../src/app/os/control-centre/control-centre';
import { DesktopIcons } from '../../../src/app/os/desktop-icons/desktop-icons';
import { DesktopWindow } from '../../../src/app/os/desktop-window/desktop-window';
import { Documents } from '../../../src/app/os/documents/documents';
import { FileSystem } from '../../../src/app/os/files/file-system';
import { Finder } from '../../../src/app/os/finder/finder';
import { Launcher } from '../../../src/app/os/launcher/launcher';
import { NoteDocument } from '../../../src/app/os/note-pad/note-document';
import { NotePad } from '../../../src/app/os/note-pad/note-pad';
import { NotificationQueue } from '../../../src/app/os/notifications/notification-queue';
import { Os } from '../../../src/app/os/os';
import { DesktopPreferences } from '../../../src/app/os/preferences/desktop-preferences';
import { ReadMe } from '../../../src/app/os/read-me/read-me';
import { DesktopSession } from '../../../src/app/os/session/desktop-session';
import { SystemDialogs } from '../../../src/app/os/system-dialogs/system-dialogs';
import { SystemSettings } from '../../../src/app/os/system-settings/system-settings';
import { Wallpaper } from '../../../src/app/os/wallpaper/wallpaper';
import { ApplicationWindow } from './application-window';
import { applications, server } from './applications';

/** Commands for dock entries that are real programs on this machine. */
const PROGRAMS: Record<string, string> = { terminal: 'foot' };

/** The demo desktop, with real applications beside its own. `build.mjs` derives its template from `os.html`. */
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
    ApplicationWindow,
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
  templateUrl: './shell.gen.html',
  styleUrl: '../../../src/app/os/os.css',
})
export class Shell extends Os {
  protected readonly _applications = applications;

  protected override _launch(id: string): void {
    const program = PROGRAMS[id];
    if (program) server.spawn(program);
    else super._launch(id);
  }
}
