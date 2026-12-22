import {
  clampToDesktop,
  nudgeOffset,
  resizedFrame,
  tileOffset,
  withinReach,
  zoomedFrame,
} from './functions';

describe('window geometry', () => {
  it('rounds a drag to whole tiles', () => {
    expect(tileOffset({ clientX: 0, clientY: 0 }, { clientX: -90, clientY: 46 }, 3.25)).toEqual({
      x: -28,
      y: 14,
    });
  });

  it('keeps the title bar on the desktop', () => {
    expect(clampToDesktop(500, -5, 100, [300, 200])).toEqual({ x: 276, y: 0 });
    expect(clampToDesktop(-200, 500, 100, [300, 200])).toEqual({ x: -76, y: 182 });
    expect(clampToDesktop(500, 500, 100, [0, 0])).toEqual({ x: 500, y: 500 });
  });

  it('brings a frame back only when its title bar is out of reach', () => {
    const frame = { x: 60, y: 40, width: 160, height: 90 };
    expect(withinReach(frame, [84, 58])).toEqual(frame);
    expect(withinReach(frame, [70, 50])).toEqual({ ...frame, x: 46, y: 32 });
  });

  it('moves by a small or large step for the arrow keys only', () => {
    expect(nudgeOffset('ArrowLeft', false)).toEqual({ x: -4, y: 0 });
    expect(nudgeOffset('ArrowDown', true)).toEqual({ x: 0, y: 16 });
    expect(nudgeOffset('a', false)).toBeNull();
  });

  it('never resizes below the minimum', () => {
    expect(resizedFrame({ x: 1, y: 2, width: 100, height: 80 }, { x: -90, y: -90 })).toEqual({
      x: 1,
      y: 2,
      width: 60,
      height: 42,
    });
  });

  it('zooms to fill the desktop inside a margin and the shadow', () => {
    expect(zoomedFrame([300, 200])).toEqual({ x: 2, y: 2, width: 295, height: 195 });
    expect(zoomedFrame([0, 200])).toBeNull();
  });
});
