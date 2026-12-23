import { DOCK_ENTRIES } from './constants';
import {
  appsOnDesk,
  dockItems,
  fittedFrame,
  frontApp,
  openPrograms,
  switcherApps,
  withClosed,
  withMinimized,
  withOpened,
  withPrograms,
  withRaised,
} from './functions';
import { Program, ProgramWindow } from '../machine/models';
import { WindowState } from './models';

const writer: Program = { id: 'writer', name: 'Writer', icon: 'text', picture: 'writer.svg' };
const minutes: ProgramWindow = {
  id: 7,
  program: 'writer',
  title: 'Minutes.odt',
  width: 600,
  height: 400,
  minWidth: 300,
  minHeight: 200,
  fullscreen: false,
  attention: true,
};

describe('desktop windows', () => {
  const state: WindowState = {
    order: ['readme', 'calculator', 'finder'],
    minimized: [],
  };

  it('opens a window in front and brings a minimized one back', () => {
    expect(withOpened(state, 'notepad').order).toEqual([
      'readme',
      'calculator',
      'finder',
      'notepad',
    ]);
    const docked = withMinimized(state, 'finder');
    expect(frontApp(docked)).toBe('calculator');
    expect(withOpened(docked, 'finder')).toEqual(state);
  });

  it('closes a window and forgets it was minimized', () => {
    const closed = withClosed(withMinimized(state, 'readme'), 'readme');
    expect(closed).toEqual({ order: ['calculator', 'finder'], minimized: [] });
  });

  it('raises only windows on the desktop', () => {
    expect(withRaised(state, 'readme').order.at(-1)).toBe('readme');
    expect(withRaised(state, 'notepad')).toBe(state);
    const docked = withMinimized(state, 'readme');
    expect(withRaised(docked, 'readme')).toBe(docked);
  });

  it('lays windows out in a fixed order, whatever their stacking', () => {
    expect(appsOnDesk(withRaised(state, 'readme')).map((app) => app.id)).toEqual([
      'finder',
      'readme',
      'calculator',
    ]);
  });

  it('lists running apps most recent first', () => {
    expect(switcherApps(state).map((app) => app.label)).toEqual([
      'Relief HD',
      'Calculator',
      'Read Me',
    ]);
  });

  it('marks running apps in the dock and fills the Trash', () => {
    const items = dockItems(DOCK_ENTRIES, { order: ['documents'], minimized: [] }, true);
    expect(items.find((item) => item.id === 'finder')?.running).toBe(true);
    expect(items.find((item) => item.id === 'notepad')?.running).toBe(false);
    expect(items.find((item) => item.id === 'trash')?.icon).toBe('trash-full');
  });

  it('puts a new program window in front, and forgets one that is gone', () => {
    const opened = withPrograms(state, ['program-7']);
    expect(opened.order).toEqual(['readme', 'calculator', 'finder', 'program-7']);
    expect(frontApp(opened)).toBe('program-7');
    expect(withPrograms(opened, ['program-7'])).toBe(opened);
    expect(withPrograms(withMinimized(opened, 'program-7'), [])).toEqual(state);
  });

  it('shows programs with their own names and pictures', () => {
    const open = openPrograms([writer], [minutes, { ...minutes, id: 8, program: 'gone' }]);
    expect(open.map(({ id }) => id)).toEqual(['program-7']);
    expect(switcherApps(withPrograms(state, ['program-7']), open)[0]).toEqual({
      id: 'program-7',
      label: 'Minutes.odt',
      icon: 'text',
      picture: 'writer.svg',
    });
  });

  it('puts a running program in the dock before the Trash', () => {
    const open = openPrograms([writer], [minutes]);
    const items = dockItems(DOCK_ENTRIES, state, false, [writer], open);
    expect(items.at(-1)?.id).toBe('trash');
    expect(items.at(-2)).toMatchObject({ id: 'writer', running: true, attention: true });
    expect(dockItems(DOCK_ENTRIES, state, false, [writer]).some(({ id }) => id === 'writer')).toBe(
      false,
    );
  });

  it('fits a window on a small desktop', () => {
    const frame = { x: 60, y: 48, width: 210, height: 118 };
    expect(fittedFrame(frame, [480, 280])).toEqual(frame);
    expect(fittedFrame(frame, [190, 300])).toEqual({
      x: 4,
      y: 48,
      width: 182,
      height: 118,
    });
    expect(fittedFrame(frame, [0, 0])).toBe(frame);
  });
});
