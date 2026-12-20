import { isContextMenuKey, placeMenu } from './functions';

describe('context menu', () => {
  it('opens from the Menu key or Shift+F10', () => {
    expect(isContextMenuKey({ key: 'ContextMenu', shiftKey: false })).toBe(true);
    expect(isContextMenuKey({ key: 'F10', shiftKey: true })).toBe(true);
    expect(isContextMenuKey({ key: 'F10', shiftKey: false })).toBe(false);
  });

  it('keeps the whole panel, shadow included, inside the viewport', () => {
    const layout = { width: 99, height: 49, tops: [] };
    const viewport = { width: 800, height: 600 };
    expect(placeMenu({ x: 10, y: 20 }, layout, 2, viewport)).toEqual({ x: 10, y: 20 });
    expect(placeMenu({ x: 790, y: 590 }, layout, 2, viewport)).toEqual({ x: 596, y: 496 });
  });
});
