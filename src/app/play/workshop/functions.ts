import { Bitmap, PixelPoint, PixelSize, QUIET_INK, icon } from '../../../lib/relief';
import { copyBitmap, largestWord } from '../functions';
import { BrickOrder, PlacedBrick } from './models';

const HEART_MARGIN = 6;
const LARGEST_HEART = 3;

export function firstDrawing(stage: PixelSize): Bitmap {
  const heart = icon('heart');
  const room = Math.min(stage.width, stage.height) - 2 * HEART_MARGIN;
  return centred(heart.scale(Math.min(LARGEST_HEART, Math.floor(room / heart.width))), stage);
}

export const wordDrawing = (word: string, stage: PixelSize): Bitmap =>
  centred(largestWord(word, stage.width * 0.9, stage.height * 0.9), stage);

export function centred(shape: Bitmap, stage: PixelSize): Bitmap {
  return new Bitmap(stage.width, stage.height).blit(
    shape,
    Math.floor((stage.width - shape.width) / 2),
    Math.floor((stage.height - shape.height) / 2),
  );
}

export function drawOver(drawing: Bitmap, path: readonly PixelPoint[], ink: 0 | 1): Bitmap {
  const next = copyBitmap(drawing);
  for (const { x, y } of path) next.set(x, y, ink);
  return next;
}

/** The bricks in the drawer, largest first. */
const BRICK_SIZES: readonly (readonly [number, number])[] = [
  [4, 2],
  [2, 4],
  [3, 2],
  [2, 3],
  [2, 2],
  [4, 1],
  [1, 4],
  [3, 1],
  [1, 3],
  [2, 1],
  [1, 2],
  [1, 1],
];

/** Covers every lit tile with a brick, taking the largest that fits from the top left on. */
export function layBricks(drawing: Bitmap): PlacedBrick[] {
  const open = copyBitmap(drawing);
  const bricks: PlacedBrick[] = [];
  const fits = (x: number, y: number, [width, height]: readonly [number, number]): boolean => {
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) if (!open.get(x + dx, y + dy)) return false;
    }
    return true;
  };
  for (let y = 0; y < open.height; y++) {
    for (let x = 0; x < open.width; x++) {
      const size = BRICK_SIZES.find((candidate) => fits(x, y, candidate));
      if (!size) continue;
      const [width, height] = size;
      open.fillRect(x, y, width, height, 0);
      bricks.push({ x, y, width, height });
    }
  }
  return bricks;
}

export function orderList(bricks: readonly PlacedBrick[]): BrickOrder[] {
  const sizeOf = ({ width, height }: PlacedBrick) =>
    `${Math.min(width, height)}×${Math.max(width, height)}`;
  const counts = new Map<string, number>();
  for (const brick of bricks) counts.set(sizeOf(brick), (counts.get(sizeOf(brick)) ?? 0) + 1);
  return BRICK_SIZES.filter(([width, height]) => width >= height)
    .map(([width, height]) => `${height}×${width}`)
    .flatMap((size) => {
      const count = counts.get(size);
      return count ? [{ size, count }] : [];
    });
}

const touching = (a: PlacedBrick, b: PlacedBrick): boolean =>
  a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height;

/** Bricks in two inks, so that most neighbours can be told apart. */
export function drawPlan(bricks: readonly PlacedBrick[], { width, height }: PixelSize): Bitmap {
  const plan = new Bitmap(width, height);
  const inks: (1 | 2)[] = [];
  bricks.forEach((brick, i) => {
    let quietNeighbours = 0;
    let darkNeighbours = 0;
    for (let j = 0; j < i; j++) {
      if (!touching(brick, bricks[j])) continue;
      if (inks[j] === QUIET_INK) quietNeighbours++;
      else darkNeighbours++;
    }
    inks[i] = darkNeighbours > quietNeighbours ? QUIET_INK : 1;
    plan.fillRect(brick.x, brick.y, brick.width, brick.height, inks[i]);
  });
  return plan;
}

interface Box {
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
}

const TILE_MM = 4;
const GAP_MM = 0.5;
const TILE_HEIGHT_MM = 2;
const PLATE_HEIGHT_MM = 1.6;
const PLATE_MARGIN_TILES = 1;
/** Tiles are sunk a little into the plate, so a printer sees one solid thing. */
const SINK_MM = 0.2;

/** Corners of a box's twelve triangles, wound so that every face looks outwards. */
const BOX_TRIANGLES: readonly (readonly [number, number, number])[] = [
  [0, 2, 1],
  [1, 2, 3],
  [4, 5, 6],
  [5, 7, 6],
  [0, 1, 4],
  [1, 5, 4],
  [2, 6, 3],
  [3, 6, 7],
  [0, 4, 2],
  [2, 4, 6],
  [1, 3, 5],
  [3, 7, 5],
];

const HEADER_BYTES = 80;
const COUNT_BYTES = 4;
const TRIANGLE_BYTES = 50;
const FLOAT_BYTES = 4;

function modelBoxes(drawing: Bitmap): Box[] {
  const { width, height } = drawing;
  const margin = PLATE_MARGIN_TILES * TILE_MM;
  const plate: Box = {
    from: [-margin, -margin, 0],
    to: [width * TILE_MM + margin, height * TILE_MM + margin, PLATE_HEIGHT_MM],
  };
  const boxes = [plate];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!drawing.get(x, y)) continue;
      const left = x * TILE_MM + GAP_MM / 2;
      const near = (height - 1 - y) * TILE_MM + GAP_MM / 2;
      const side = TILE_MM - GAP_MM;
      boxes.push({
        from: [left, near, PLATE_HEIGHT_MM - SINK_MM],
        to: [left + side, near + side, PLATE_HEIGHT_MM + TILE_HEIGHT_MM],
      });
    }
  }
  return boxes;
}

/** The part of the drawing that has tiles in it. */
export function trimmed(drawing: Bitmap): Bitmap {
  const xs: number[] = [];
  const ys: number[] = [];
  drawing.data.forEach((tile, i) => {
    if (!tile) return;
    xs.push(i % drawing.width);
    ys.push(Math.floor(i / drawing.width));
  });
  if (!xs.length) return new Bitmap(0, 0);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return new Bitmap(Math.max(...xs) - left + 1, Math.max(...ys) - top + 1).blit(
    drawing,
    -left,
    -top,
  );
}

/** The drawing as a binary STL file: tiles standing on a plate, in millimetres. */
export function printableModel(drawing: Bitmap): ArrayBuffer {
  const boxes = modelBoxes(trimmed(drawing));
  const triangles = boxes.length * BOX_TRIANGLES.length;
  const buffer = new ArrayBuffer(HEADER_BYTES + COUNT_BYTES + triangles * TRIANGLE_BYTES);
  const view = new DataView(buffer);
  view.setUint32(HEADER_BYTES, triangles, true);
  let at = HEADER_BYTES + COUNT_BYTES;
  const normalBytes = 3 * FLOAT_BYTES;
  for (const { from, to } of boxes) {
    const corner = (i: number) => [
      i & 1 ? to[0] : from[0],
      i & 2 ? to[1] : from[1],
      i & 4 ? to[2] : from[2],
    ];
    for (const triangle of BOX_TRIANGLES) {
      triangle.flatMap(corner).forEach((value, i) => {
        view.setFloat32(at + normalBytes + i * FLOAT_BYTES, value, true);
      });
      at += TRIANGLE_BYTES;
    }
  }
  return buffer;
}

interface Run {
  readonly lit: boolean;
  readonly length: number;
}

function runsOf(row: readonly boolean[]): Run[] {
  return row.reduce<Run[]>((runs, lit) => {
    const last = runs[runs.length - 1];
    return last?.lit === lit
      ? [...runs.slice(0, -1), { lit, length: last.length + 1 }]
      : [...runs, { lit, length: 1 }];
  }, []);
}

const STITCH_BORDER = 3;

/**
 * The drawing as purl stitches on plain knitting, from the bottom row up. The
 * wrong side is worked from the other end and with the stitches turned round.
 */
export function knittingPattern(drawing: Bitmap): string {
  const motif = trimmed(drawing);
  const stitches = motif.width + 2 * STITCH_BORDER;
  const rows = Array.from({ length: motif.height }, (_, i) => {
    const y = motif.height - 1 - i;
    const rightSide = i % 2 === 0;
    const seen = Array.from({ length: stitches }, (_, x) => motif.get(x - STITCH_BORDER, y) > 0);
    const worked = rightSide ? seen.reverse() : seen;
    const steps = runsOf(worked).map(
      ({ lit, length }) => `${lit === rightSide ? 'p' : 'k'}${length}`,
    );
    return `Row ${i + 1} (${rightSide ? 'right' : 'wrong'} side): ${steps.join(', ')}`;
  });
  return [`Cast on ${stitches} stitches.`, ...rows, 'Cast off.', ''].join('\n');
}
