/**
 * Where a cursor's top-left edge goes along one axis, in CSS pixels: the
 * pointer snapped to the plane's tile grid, so it moves one tile at a time,
 * then shifted so the hot spot sits on it.
 */
export function snapToTiles(offset: number, tile: number, hotspot: number): number {
  return Math.round(offset / tile) * tile - hotspot * tile;
}
