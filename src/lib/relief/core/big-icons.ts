import { BIG_ICON_SIZE, PATTERNS } from './constants';
import { drawText } from './font';
import { Bitmap } from './raster';
import { BigIconName } from './types';

const S = BIG_ICON_SIZE;

/** A document with a folded corner: the base of every file icon. */
function page(b: Bitmap, x = 6, y = 2, w = 20, h = 28, fold = 6): void {
  b.hline(x, y, w - fold);
  b.vline(x, y, h);
  b.hline(x, y + h - 1, w);
  b.vline(x + w - 1, y + fold, h - fold);
  b.line(x + w - fold, y, x + w - 1, y + fold - 1);
  b.vline(x + w - fold, y, fold);
  b.hline(x + w - fold, y + fold - 1, fold);
}

const DRAW: Record<BigIconName, (b: Bitmap) => void> = {
  folder: (b) => {
    b.hline(3, 7, 10);
    b.line(13, 7, 15, 9);
    b.hline(15, 9, 14);
    b.frameRect(3, 9, 26, 18, 1);
    b.vline(3, 7, 3);
    b.hline(4, 11, 24);
  },
  'folder-open': (b) => {
    b.hline(3, 7, 10);
    b.line(13, 7, 15, 9);
    b.hline(15, 9, 12);
    b.vline(3, 7, 20);
    b.vline(26, 9, 5);
    b.hline(3, 26, 22);
    // The open flap, tipped forward.
    b.hline(8, 14, 22);
    b.line(8, 14, 3, 26);
    b.line(29, 14, 24, 26);
  },
  document: (b) => {
    page(b);
  },
  text: (b) => {
    page(b);
    for (let y = 11; y < 27; y += 3) b.hline(9, y, y === 26 ? 8 : 14);
  },
  picture: (b) => {
    page(b);
    b.frameRect(9, 11, 14, 15, 1);
    b.disc(18.5, 15, 1.6);
    b.line(10, 24, 14, 19);
    b.line(14, 19, 17, 22);
    b.line(17, 22, 19, 20);
    b.line(19, 20, 22, 24);
  },
  app: (b) => {
    // A diamond with a hand on it: the old sign for "this runs".
    b.line(16, 3, 29, 16);
    b.line(29, 16, 16, 29);
    b.line(16, 29, 3, 16);
    b.line(3, 16, 16, 3);
    b.fillRect(12, 13, 8, 2);
    b.fillRect(12, 17, 8, 2);
    b.fillRect(15, 10, 2, 12);
  },
  disk: (b) => {
    b.frameRound(2, 9, 28, 14, 2, 1);
    b.hline(3, 18, 26);
    b.fillRect(5, 20, 3, 1);
    b.fillRect(24, 20, 3, 1);
    b.fillPattern(10, 12, 12, 4, PATTERNS.gray);
  },
  trash: (b) => {
    b.frameRect(7, 9, 18, 21, 1);
    b.hline(5, 7, 22);
    b.frameRect(13, 4, 6, 3, 1);
    for (let x = 11; x < 23; x += 4) b.vline(x, 12, 15);
  },
  'trash-full': (b) => {
    b.frameRect(7, 9, 18, 21, 1);
    // The lid sits askew on what is inside.
    b.line(5, 6, 26, 3);
    b.line(5, 7, 26, 4);
    b.fillPattern(8, 7, 16, 3, PATTERNS.dark);
    for (let x = 11; x < 23; x += 4) b.vline(x, 12, 15);
  },
  mail: (b) => {
    b.frameRect(3, 8, 26, 17, 1);
    b.line(3, 8, 16, 18);
    b.line(28, 8, 16, 18);
  },
  clock: (b) => {
    b.ring(15.5, 15.5, 13, 12);
    b.fillRect(15, 7, 2, 10);
    b.line(16, 16, 22, 19);
    b.line(16, 17, 22, 20);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      b.set(Math.round(15.5 + Math.sin(a) * 10), Math.round(15.5 - Math.cos(a) * 10));
    }
  },
  paint: (b) => {
    b.frameRect(3, 3, 26, 26, 1);
    b.fillPattern(4, 4, 24, 6, PATTERNS.gray);
    b.hline(4, 10, 24);
    // A brush laid across the canvas.
    b.line(8, 26, 22, 12);
    b.line(9, 26, 23, 12);
    b.fillRect(22, 10, 4, 3);
  },
  calculator: (b) => {
    b.frameRound(6, 2, 20, 28, 2, 1);
    b.frameRect(9, 5, 14, 6, 1);
    drawText(b, '42', 13, 6);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) b.fillRect(9 + c * 5, 14 + r * 4, 3, 2);
  },
  settings: (b) => {
    // A gear: a ring with eight teeth.
    b.ring(15.5, 15.5, 9, 7);
    b.ring(15.5, 15.5, 3.5, 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.round(15.5 + Math.cos(a) * 11);
      const y = Math.round(15.5 + Math.sin(a) * 11);
      b.fillRect(x - 1, y - 1, 3, 3);
    }
  },
  terminal: (b) => {
    b.frameRect(2, 4, 28, 22, 1);
    b.fillRect(3, 5, 26, 20);
    b.line(6, 9, 10, 13, 0);
    b.line(6, 17, 10, 13, 0);
    b.hline(12, 18, 7, 0);
    b.vline(13, 27, 2);
    b.hline(9, 29, 14);
  },
  caution: (b) => {
    // A triangle with a bar and a dot: take care.
    b.line(16, 2, 30, 28);
    b.line(16, 2, 2, 28);
    b.hline(2, 28, 29);
    b.line(16, 3, 29, 27);
    b.line(16, 3, 3, 27);
    b.fillRect(15, 10, 3, 10);
    b.fillRect(15, 23, 3, 3);
  },
  stop: (b) => {
    // An octagon with a bar through it: this cannot go on.
    const pts: [number, number][] = [
      [10, 2],
      [22, 2],
      [30, 10],
      [30, 22],
      [22, 30],
      [10, 30],
      [2, 22],
      [2, 10],
    ];
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length];
      b.line(x, y, nx, ny);
    });
    b.fillRect(8, 14, 17, 5);
  },
  lock: (b) => {
    b.frameRound(6, 13, 20, 16, 2, 1);
    b.frameRound(10, 3, 12, 14, 5, 2);
    b.fillRect(7, 14, 18, 14, 0);
    b.disc(15.5, 19.5, 2);
    b.fillRect(15, 20, 2, 5);
  },
  power: (b) => {
    b.ring(15.5, 17.5, 12, 10);
    b.fillRect(11, 3, 10, 9, 0);
    b.fillRect(15, 3, 2, 14);
  },
  note: (b) => {
    // A face in a speech balloon: for your information.
    b.frameRound(2, 3, 28, 20, 6, 1);
    b.line(8, 22, 6, 29);
    b.line(6, 29, 13, 22);
    b.fillRect(11, 9, 2, 3);
    b.fillRect(19, 9, 2, 3);
    b.line(10, 16, 13, 18);
    b.hline(13, 18, 6);
    b.line(19, 18, 22, 16);
  },
  music: (b) => {
    b.fillRect(11, 6, 2, 17);
    b.fillRect(23, 4, 2, 17);
    b.line(12, 6, 24, 4);
    b.line(12, 7, 24, 5);
    b.line(12, 8, 24, 6);
    b.disc(9.5, 23.5, 3.2);
    b.disc(21.5, 21.5, 3.2);
  },
};

export const BIG_ICON_NAMES = Object.keys(DRAW) as BigIconName[];

/** Everything outside the drawing that can be reached from the border. */
function silhouette(lines: Bitmap): Bitmap {
  const out = new Bitmap(S, S);
  out.fillRect(0, 0, S, S);
  const stack: number[] = [];
  for (let i = 0; i < S; i++) stack.push(i, 0, i, S - 1, 0, i, S - 1, i);
  while (stack.length) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    if (x < 0 || y < 0 || x >= S || y >= S || !out.get(x, y) || lines.get(x, y)) continue;
    out.set(x, y, 0);
    stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }
  return out;
}

interface BigIconArt {
  readonly lines: Bitmap;
  readonly mask: Bitmap;
}

const cache = new Map<BigIconName, BigIconArt>();

function build(name: BigIconName): BigIconArt {
  let entry = cache.get(name);
  if (!entry) {
    const lines = new Bitmap(S, S);
    DRAW[name](lines);
    entry = { lines, mask: silhouette(lines) };
    cache.set(name, entry);
  }
  return entry;
}

/**
 * A desktop icon: a 32 × 32 bitmap for a file, folder, disk or app, drawn
 * with one-pixel lines the way desktop icons have always been. Selected, it
 * is inverted inside its silhouette.
 */
export function bigIcon(name: BigIconName, selected = false): Bitmap {
  const { lines, mask } = build(name);
  if (!selected) return lines;
  // Fill the silhouette and knock out the lines inside it; the outline,
  // where the silhouette meets the plane, stays lit.
  const b = new Bitmap(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (!mask.get(x, y)) continue;
      const edge =
        !mask.get(x - 1, y) || !mask.get(x + 1, y) || !mask.get(x, y - 1) || !mask.get(x, y + 1);
      b.set(x, y, edge || !lines.get(x, y) ? 1 : 0);
    }
  }
  return b;
}

/** The icon's silhouette, for hit areas and drop shadows. */
export function bigIconMask(name: BigIconName): Bitmap {
  return build(name).mask;
}
