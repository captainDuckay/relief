import {
  clampToDesktop,
  drawWindowChrome,
  landingAt,
  nudgeOffset,
  placedFrame,
  pulledFrame,
  resizedFrame,
  windowMenu,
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

  it('puts two windows side by side with the same gap all round', () => {
    const left = placedFrame('left', [300, 200])!;
    const right = placedFrame('right', [300, 200])!;
    expect(left).toEqual({ x: 2, y: 2, width: 146, height: 195 });
    expect(right).toEqual({ x: 151, y: 2, width: 146, height: 195 });
    expect(placedFrame('left', [0, 0])).toBeNull();
  });

  it('puts four windows in the corners with the same gap between them', () => {
    const [topLeft, bottomRight] = (['top-left', 'bottom-right'] as const).map((corner) =>
      placedFrame(corner, [300, 200])!,
    );
    expect(topLeft).toEqual({ x: 2, y: 2, width: 146, height: 96 });
    expect(bottomRight).toEqual({ x: 151, y: 101, width: 146, height: 96 });
  });

  it('lands where the pointer is dropped: a side, a corner or the top', () => {
    const landing = (x: number, y: number) => landingAt({ x, y }, [300, 200]);
    expect(landing(0, 100)).toBe('left');
    expect(landing(299, 100)).toBe('right');
    expect(landing(-4, 10)).toBe('top-left');
    expect(landing(300, 190)).toBe('bottom-right');
    expect(landing(150, 0)).toBe('full');
    expect(landing(150, 100)).toBeNull();
    expect(landing(150, 199)).toBeNull();
    expect(landingAt({ x: 0, y: 0 }, [0, 0])).toBeNull();
  });

  it('gives a pulled window its size back with the pointer over the same part of it', () => {
    const placed = { x: 2, y: 2, width: 200, height: 195 };
    const before = { x: 60, y: 40, width: 100, height: 80 };
    expect(pulledFrame(placed, before, { x: 152, y: 8 })).toEqual({ ...before, x: 77, y: 2 });
  });

  it('draws only a frame round content with a title bar of its own', () => {
    const chrome = {
      width: 80,
      height: 60,
      title: 'Music',
      active: true,
      collapsed: false,
      closable: true,
      zoomable: true,
      minimizable: true,
      resizable: false,
    };
    const lit = (bare: boolean) => {
      const drawn = drawWindowChrome({ ...chrome, bare })!;
      let inside = 0;
      for (let y = 1; y < 58; y++) for (let x = 1; x < 78; x++) inside += drawn.get(x, y);
      return inside;
    };
    expect(lit(true)).toBe(0);
    expect(lit(false)).toBeGreaterThan(0);
  });

  it('never resizes below the smallest size a program allows', () => {
    const start = { x: 0, y: 0, width: 200, height: 150 };
    expect(resizedFrame(start, { x: -150, y: -140 }, { width: 120, height: 90 })).toMatchObject({
      width: 120,
      height: 90,
    });
  });

  it('offers in the menu only what the window allows', () => {
    const everything = {
      placement: null,
      collapsed: false,
      closable: true,
      zoomable: true,
      minimizable: true,
      resizable: true,
    };
    const values = (state: Parameters<typeof windowMenu>[0]) =>
      windowMenu(state).map(({ value }) => value);
    expect(values(everything)).toEqual([
      'full',
      'left',
      'right',
      'roll',
      undefined,
      'minimize',
      'close',
    ]);
    expect(values({ ...everything, placement: 'left' })[0]).toBe('back');
    expect(values({ ...everything, closable: false, minimizable: false, zoomable: false })).toEqual(
      ['roll'],
    );
  });
});
