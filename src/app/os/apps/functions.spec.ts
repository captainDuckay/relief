import { DOCK_ENTRIES } from './constants';
import {
  appsOnDesk,
  dockItems,
  fittedFrame,
  frontApp,
  switcherApps,
  withClosed,
  withMinimized,
  withOpened,
  withRaised,
} from './functions';
import { WindowState } from './models';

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
    expect(
      appsOnDesk(withRaised(state, 'readme')).map((app) => app.id),
    ).toEqual(['finder', 'readme', 'calculator']);
  });

  it('lists running apps most recent first', () => {
    expect(switcherApps(state).map((app) => app.label)).toEqual([
      'Relief HD',
      'Calculator',
      'Read Me',
    ]);
  });

  it('marks running apps in the dock and fills the Trash', () => {
    const items = dockItems(
      DOCK_ENTRIES,
      { order: ['documents'], minimized: [] },
      true,
    );
    expect(items.find((item) => item.id === 'finder')?.running).toBe(true);
    expect(items.find((item) => item.id === 'notepad')?.running).toBe(false);
    expect(items.find((item) => item.id === 'trash')?.icon).toBe('trash-full');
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
