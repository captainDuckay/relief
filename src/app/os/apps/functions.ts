import { DockItem, LauncherApp, OverviewWindow, SwitcherApp } from '../../../lib/relief';
import { Program, ProgramWindow } from '../machine/models';
import { APPS, TRASH_DOCK_ID, WINDOW_MARGIN_TILES } from './constants';
import { AppDefinition, AppFrame, DockEntry, OpenProgram, WindowState } from './models';
import { AppId, ProgramWindowId, WindowId } from './types';

const byId = new Map(APPS.map((app) => [app.id, app]));

export function appDefinition(id: AppId): AppDefinition {
  const app = byId.get(id);
  if (!app) throw new Error(`No app called ${id}`);
  return app;
}

const without = (ids: readonly WindowId[], id: WindowId): WindowId[] => ids.filter((x) => x !== id);

export const withOpened = (state: WindowState, id: WindowId): WindowState => ({
  order: [...without(state.order, id), id],
  minimized: without(state.minimized, id),
});

export const withClosed = (state: WindowState, id: WindowId): WindowState => ({
  order: without(state.order, id),
  minimized: without(state.minimized, id),
});

export const withMinimized = (state: WindowState, id: WindowId): WindowState =>
  state.order.includes(id) && !state.minimized.includes(id)
    ? { ...state, minimized: [...state.minimized, id] }
    : state;

export const withRaised = (state: WindowState, id: WindowId): WindowState =>
  state.order.at(-1) === id || !state.order.includes(id) || state.minimized.includes(id)
    ? state
    : { ...state, order: [...without(state.order, id), id] };

export const programWindowId = (window: ProgramWindow): ProgramWindowId => `program-${window.id}`;

const isProgramWindow = (id: WindowId): id is ProgramWindowId => id.startsWith('program-');

/** Every open window of a program that is installed. */
export const openPrograms = (
  installed: readonly Program[],
  windows: readonly ProgramWindow[],
): OpenProgram[] =>
  windows.flatMap((window) => {
    const program = installed.find(({ id }) => id === window.program);
    return program ? [{ id: programWindowId(window), window, program }] : [];
  });

/** The state with the windows programs have open now: new ones in front, closed ones gone. */
export function withPrograms(state: WindowState, open: readonly ProgramWindowId[]): WindowState {
  const isThere = (id: WindowId) => !isProgramWindow(id) || open.includes(id);
  const opened = open.filter((id) => !state.order.includes(id));
  if (!opened.length && state.order.every(isThere)) return state;
  return {
    order: [...state.order.filter(isThere), ...opened],
    minimized: state.minimized.filter(isThere),
  };
}

export const frontApp = (state: WindowState): WindowId | null =>
  state.order.filter((id) => !state.minimized.includes(id)).at(-1) ?? null;

export const appsOnDesk = (state: WindowState): AppDefinition[] =>
  APPS.filter((app) => state.order.includes(app.id) && !state.minimized.includes(app.id));

export const switcherApps = (
  state: WindowState,
  open: readonly OpenProgram[] = [],
): SwitcherApp[] =>
  [...state.order].reverse().flatMap((id): SwitcherApp[] => {
    if (!isProgramWindow(id)) {
      const app = appDefinition(id);
      return [{ id, label: app.title, icon: app.icon }];
    }
    const shown = open.find((program) => program.id === id);
    if (!shown) return [];
    const { icon, picture } = shown.program;
    return [{ id, label: shown.window.title, icon, picture }];
  });

/** The windows of the overview: a program's is found by the program's name too. */
export const overviewWindows = (
  windows: readonly SwitcherApp[],
  open: readonly OpenProgram[],
): OverviewWindow[] =>
  windows.map((window) => {
    const program = open.find(({ id }) => id === window.id)?.program;
    return { ...window, keywords: program && [program.name, ...(program.keywords ?? [])] };
  });

/** Everything that can be started: the desktop's own apps and the programs on the computer. */
export const launcherApps = (installed: readonly Program[]): LauncherApp[] => [
  ...APPS.map(({ id, title, icon }) => ({ id, label: title, icon })),
  ...installed.map(({ id, name, icon, picture, keywords }) => ({
    id,
    label: name,
    icon,
    picture,
    keywords,
  })),
];

export function dockItems(
  entries: readonly DockEntry[],
  state: WindowState,
  trashFull: boolean,
  installed: readonly Program[] = [],
  open: readonly OpenProgram[] = [],
): DockItem[] {
  const programItem = (program: Program): DockItem => {
    const windows = open.filter((shown) => shown.program.id === program.id);
    return {
      id: program.id,
      label: program.name,
      icon: program.icon,
      picture: program.picture,
      running: windows.length > 0,
      attention: windows.some(({ window }) => window.attention),
    };
  };
  const pinned = new Set(entries.map(({ program }) => program));
  const visiting = installed
    .filter(({ id }) => !pinned.has(id) && open.some(({ program }) => program.id === id))
    .map(programItem);
  const items = entries.map((entry) => {
    const program = installed.find(({ id }) => id === entry.program);
    if (program) return programItem(program);
    const runs = entry.runs ?? (entry.opens ? [entry.opens] : []);
    const running = runs.some((id) => state.order.includes(id));
    const icon = entry.id === TRASH_DOCK_ID && trashFull ? 'trash-full' : entry.icon;
    return { id: entry.id, label: entry.label, icon, running };
  });
  const isTrash = ({ id }: DockItem) => id === TRASH_DOCK_ID;
  return [...items.filter((item) => !isTrash(item)), ...visiting, ...items.filter(isTrash)];
}

export function fittedFrame(frame: AppFrame, [deskWidth, deskHeight]: readonly number[]): AppFrame {
  if (!deskWidth || !deskHeight) return frame;
  const room = (length: number) => Math.max(0, length - WINDOW_MARGIN_TILES * 2);
  const width = Math.min(frame.width, room(deskWidth));
  const height = frame.height ? Math.min(frame.height, room(deskHeight)) : 0;
  const x = Math.max(
    WINDOW_MARGIN_TILES,
    Math.min(frame.x, deskWidth - width - WINDOW_MARGIN_TILES),
  );
  const y = Math.max(0, Math.min(frame.y, deskHeight - (height || 0) - WINDOW_MARGIN_TILES));
  return { x, y, width, height };
}
