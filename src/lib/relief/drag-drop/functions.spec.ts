import { beyondThreshold, cycle, ghostBitmap, highlightBox, hitTest } from './functions';

describe('drag and drop hit testing', () => {
  const window = { id: 'window', box: { left: 0, top: 0, width: 300, height: 200 } };
  const folder = { id: 'folder', box: { left: 20, top: 20, width: 40, height: 40 } };

  it('finds the innermost target under a point', () => {
    expect(hitTest({ x: 30, y: 30 }, [window, folder])).toBe('folder');
    expect(hitTest({ x: 100, y: 100 }, [window, folder])).toBe('window');
    expect(hitTest({ x: 400, y: 100 }, [window, folder])).toBeNull();
  });

  it('treats the right and bottom edges as outside', () => {
    expect(hitTest({ x: 60, y: 30 }, [folder])).toBeNull();
  });

  it('starts a drag only past the threshold', () => {
    expect(beyondThreshold({ x: 0, y: 0 }, { x: 2, y: 2 }, 4)).toBe(false);
    expect(beyondThreshold({ x: 0, y: 0 }, { x: 3, y: 3 }, 4)).toBe(true);
  });

  it('cycles through targets in both directions', () => {
    const ids = ['a', 'b', 'c'];
    expect(cycle(ids, null, 1)).toBe('a');
    expect(cycle(ids, null, -1)).toBe('c');
    expect(cycle(ids, 'c', 1)).toBe('a');
    expect(cycle(ids, 'a', -1)).toBe('c');
    expect(cycle([], 'a', 1)).toBeNull();
  });

  it('snaps the highlight to whole tiles around its target', () => {
    const box = highlightBox({ left: 10, top: 11, width: 30, height: 29 }, 3);
    expect(box.left % 3).toBe(0);
    expect(box.width % 3).toBe(0);
    expect(box.left).toBeLessThan(10);
  });

  it('draws a ghost with a dotted outline', () => {
    const ghost = ghostBitmap({ id: 'f', label: 'Report', bigIcon: 'document' });
    expect(ghost.width).toBeGreaterThanOrEqual(32);
    expect(ghost.litCount()).toBeGreaterThan(0);
  });
});
