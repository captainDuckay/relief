import { tileGeometry } from '../lib/relief/core/functions';
import { ClientPoint } from '../lib/relief/core/models';
import { readPitch } from '../lib/relief/core/painter';

const OPAQUE_ENOUGH = 128;

/** Reads a component's drawn ink: whether a tile lies under a viewport point. */
function inkReader(tiles: Element): (point: ClientPoint) => boolean {
  const canvases = [...tiles.querySelectorAll<HTMLCanvasElement>('canvas.ink')].map((canvas) => ({
    canvas,
    box: canvas.getBoundingClientRect(),
    alpha: canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data,
  }));
  return ({ clientX, clientY }) =>
    canvases.some(({ canvas, box, alpha }) => {
      const x = Math.floor(((clientX - box.left) / box.width) * canvas.width);
      const y = Math.floor(((clientY - box.top) / box.height) * canvas.height);
      if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return false;
      return alpha[(y * canvas.width + x) * 4 + 3] > OPAQUE_ENOUGH;
    });
}

/**
 * Where a component's paper and its painted outline disagree, row by row: the
 * outermost tiles of a row must lie on paper, and the places just outside them
 * must not. Empty when the paper follows the outline.
 */
export function paperMismatches(component: Element): string[] {
  const paper = component.querySelector<HTMLElement>('.rl-paper')!;
  const tiles = paper.parentElement!.querySelector('rl-tiles')!;
  const box = tiles.getBoundingClientRect();
  const tile = tileGeometry(readPitch(tiles as HTMLElement), devicePixelRatio).cssTile;
  const columns = Array.from({ length: Math.round(box.width / tile) }, (_, x) => x);
  const rows = Array.from({ length: Math.round(box.height / tile) }, (_, y) => y);
  if (!rows.length) return ['no tiles drawn'];
  const middle = (x: number, y: number): ClientPoint => ({
    clientX: box.left + (x + 0.5) * tile,
    clientY: box.top + (y + 0.5) * tile,
  });
  const isInked = inkReader(tiles);
  const hasPaper = ({ clientX, clientY }: ClientPoint): boolean =>
    document.elementsFromPoint(clientX, clientY).includes(paper);

  // Hit testing honours clip-path, but skips what ignores the pointer. Set it
  // once: waitFor runs again on every change to the DOM.
  if (paper.style.pointerEvents !== 'auto') paper.style.pointerEvents = 'auto';
  return rows.flatMap((y) => {
    const inked = columns.filter((x) => isInked(middle(x, y)));
    if (!inked.length) return [`row ${y} has no tiles`];
    const first = inked[0];
    const last = inked[inked.length - 1];
    return [
      ...[first, last].filter((x) => !hasPaper(middle(x, y))).map((x) => `no paper at ${x},${y}`),
      ...[first - 1, last + 1]
        .filter((x) => hasPaper(middle(x, y)))
        .map((x) => `paper outside at ${x},${y}`),
    ];
  });
}
