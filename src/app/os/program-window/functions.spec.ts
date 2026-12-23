import { ProgramWindow } from '../machine/models';
import { openingFrame, windowAround } from './functions';

const window: ProgramWindow = {
  id: 1,
  program: 'writer',
  title: 'Writer',
  width: 600,
  height: 301,
  minWidth: 300,
  minHeight: 200,
  fullscreen: false,
  attention: false,
};

describe('program windows', () => {
  it('leaves the program at least the room it asks for', () => {
    expect(windowAround(600, 301, 3)).toEqual({ width: 203, height: 121 });
    expect(windowAround(600, 301, 2)).toEqual({ width: 303, height: 171 });
  });

  it('opens each window beside the one before, and starts over', () => {
    const first = openingFrame(window, 3);
    expect(openingFrame({ ...window, id: 2 }, 3)).toMatchObject({
      x: first.x + 14,
      y: first.y + 14,
    });
    expect(openingFrame({ ...window, id: 7 }, 3)).toEqual(first);
  });
});
