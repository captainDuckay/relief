import { DockItem, SwitcherApp } from '../../../lib/relief';
import { APPS, TRASH_DOCK_ID, WINDOW_MARGIN_TILES } from './constants';
import { AppDefinition, AppFrame, DockEntry, WindowState } from './models';
import { AppId } from './types';

const byId = new Map(APPS.map((app) => [app.id, app]));

export function appDefinition(id: AppId): AppDefinition {
  const app = byId.get(id);
  if (!app) throw new Error(`No app called ${id}`);
  return app;
}

const without = (ids: readonly AppId[], id: AppId): AppId[] =>
  ids.filter((x) => x !== id);

export const withOpened = (state: WindowState, id: AppId): WindowState => ({
  order: [...without(state.order, id), id],
  minimized: without(state.minimized, id),
});

export const withClosed = (state: WindowState, id: AppId): WindowState => ({
  order: without(state.order, id),
  minimized: without(state.minimized, id),
});

export const withMinimized = (state: WindowState, id: AppId): WindowState =>
  state.order.includes(id) && !state.minimized.includes(id)
    ? { ...state, minimized: [...state.minimized, id] }
    : state;

export const withRaised = (state: WindowState, id: AppId): WindowState =>
  state.order.at(-1) === id ||
  !state.order.includes(id) ||
  state.minimized.includes(id)
    ? state
    : { ...state, order: [...without(state.order, id), id] };

export const frontApp = (state: WindowState): AppId | null =>
  state.order.filter((id) => !state.minimized.includes(id)).at(-1) ?? null;

export const appsOnDesk = (state: WindowState): AppDefinition[] =>
  APPS.filter(
    (app) => state.order.includes(app.id) && !state.minimized.includes(app.id),
  );

export const switcherApps = (state: WindowState): SwitcherApp[] =>
  [...state.order].reverse().map((id) => {
    const app = appDefinition(id);
    return { id: app.id, label: app.title, icon: app.icon };
  });

export function dockItems(
  entries: readonly DockEntry[],
  state: WindowState,
  trashFull: boolean,
): DockItem[] {
  return entries.map((entry) => {
    const runs = entry.runs ?? (entry.opens ? [entry.opens] : []);
    const running = runs.some((id) => state.order.includes(id));
    const icon =
      entry.id === TRASH_DOCK_ID && trashFull ? 'trash-full' : entry.icon;
    return { id: entry.id, label: entry.label, icon, running };
  });
}

export function fittedFrame(
  frame: AppFrame,
  [deskWidth, deskHeight]: readonly number[],
): AppFrame {
  if (!deskWidth || !deskHeight) return frame;
  const room = (length: number) =>
    Math.max(0, length - WINDOW_MARGIN_TILES * 2);
  const width = Math.min(frame.width, room(deskWidth));
  const height = frame.height ? Math.min(frame.height, room(deskHeight)) : 0;
  const x = Math.max(
    WINDOW_MARGIN_TILES,
    Math.min(frame.x, deskWidth - width - WINDOW_MARGIN_TILES),
  );
  const y = Math.max(
    0,
    Math.min(frame.y, deskHeight - (height || 0) - WINDOW_MARGIN_TILES),
  );
  return { x, y, width, height };
}
