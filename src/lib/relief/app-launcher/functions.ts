import { matchesSearch } from '../preferences/functions';
import { LauncherApp } from './models';
import { GridMove } from './types';

const KEY_MOVES: Readonly<Partial<Record<string, GridMove>>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Home: 'first',
  End: 'last',
};

export const gridMoveFor = (key: string): GridMove | undefined => KEY_MOVES[key];

/** The apps a search finds, by name or keyword, in alphabetical order. */
export const foundApps = (apps: readonly LauncherApp[], query: string): LauncherApp[] =>
  apps
    .filter(({ label, keywords = [] }) => matchesSearch({ label, keywords }, query))
    .sort((a, b) => a.label.localeCompare(b.label));

/** How many items share the first row, from the top of each item. */
export function columnsOf(tops: readonly number[]): number {
  const secondRow = tops.findIndex((top) => top !== tops[0]);
  return secondRow < 0 ? tops.length : secondRow;
}

/**
 * The index a move reaches in a grid of `count` items, `columns` to a row.
 * Moving down from the last whole row lands on the last item; -1 means up
 * and out of the grid.
 */
export function gridIndex(move: GridMove, at: number, count: number, columns: number): number {
  const last = count - 1;
  const targets: Record<GridMove, number> = {
    left: Math.max(0, at - 1),
    right: Math.min(last, at + 1),
    up: at - columns < 0 ? -1 : at - columns,
    down:
      Math.floor(at / columns) === Math.floor(last / columns) ? at : Math.min(last, at + columns),
    first: 0,
    last,
  };
  return targets[move];
}
