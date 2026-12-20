import { MenuLayout } from '../menu/models';
import { ViewportPoint, ViewportSize } from './models';

const SHADOW_PX = 1;
const EDGE_MARGIN_PX = 4;

/** Whether a key press asks for the context menu: the Menu key, or Shift+F10. */
export function isContextMenuKey({
  key,
  shiftKey,
}: Pick<KeyboardEvent, 'key' | 'shiftKey'>): boolean {
  return key === 'ContextMenu' || (shiftKey && key === 'F10');
}

/**
 * Where a menu panel opened at `anchor` goes so that all of it stays on
 * screen, for tiles `tileSize` CSS pixels wide.
 */
export function placeMenu(
  anchor: ViewportPoint,
  layout: MenuLayout,
  tileSize: number,
  viewport: ViewportSize,
): ViewportPoint {
  const width = (layout.width + SHADOW_PX) * tileSize;
  const height = (layout.height + SHADOW_PX) * tileSize;
  return {
    x: Math.max(0, Math.min(anchor.x, viewport.width - width - EDGE_MARGIN_PX)),
    y: Math.max(0, Math.min(anchor.y, viewport.height - height - EDGE_MARGIN_PX)),
  };
}
