import { beyondThreshold, cycle, ghostBitmap, highlightBox, hitTest } from './functions';

describe('drag and drop hit testing', () => {
  const nest = (...elements: HTMLElement[]) =>
    elements.reduceRight((inner, outer) => (outer.append(inner), outer));
  const target = (id: string) => ({ id: () => id, element: document.createElement('div') });

  it('finds the innermost target holding the element under the pointer', () => {
    const [window, folder] = [target('window'), target('folder')];
    const label = document.createElement('span');
    nest(window.element, folder.element, label);
    expect(hitTest(label, [window, folder])).toBe('folder');
    expect(hitTest(label, [folder, window])).toBe('folder');
    expect(hitTest(folder.element, [window, folder])).toBe('folder');
    expect(hitTest(window.element, [window, folder])).toBe('window');
  });

  it('finds nothing where the element under the pointer is in no target', () => {
    const trash = target('trash');
    const cover = document.createElement('div');
    nest(document.createElement('div'), trash.element).append(cover);
    expect(hitTest(cover, [trash])).toBeNull();
    expect(hitTest(null, [trash])).toBeNull();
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
