import { Bitmap } from '../../../lib/relief';
import { PICTURE_SIDE } from './constants';

const MIDDLE = PICTURE_SIDE / 2;

const canvas = (): Bitmap => new Bitmap(PICTURE_SIDE, PICTURE_SIDE);

/** Fills rows from `top` to `bottom`, each as wide on both sides of `cx` as `reach` says. */
function silhouette(
  b: Bitmap,
  cx: number,
  top: number,
  bottom: number,
  reach: (share: number) => number,
): void {
  for (let y = top; y <= bottom; y++) {
    const half = Math.round(reach((y - top) / (bottom - top)));
    if (half > 0) b.hline(cx - half, y, half * 2);
  }
}

function oval(b: Bitmap, cx: number, cy: number, rx: number, ry: number, ink: 0 | 1 = 1): void {
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)));
    b.hline(cx - half, y, half * 2, ink);
  }
}

export function rocket(): Bitmap {
  const b = canvas();
  silhouette(b, MIDDLE - 13, 40, 64, (t) => 9 * Math.min(1, t * 1.4));
  silhouette(b, MIDDLE + 13, 40, 64, (t) => 9 * Math.min(1, t * 1.4));
  silhouette(b, MIDDLE, 0, 62, (t) => 15 * Math.sin(Math.PI * (0.06 + t * 0.72)) ** 0.8);
  b.frameRound(MIDDLE - 17, 38, 34, 27, 0, 1, 0);
  silhouette(b, MIDDLE, 0, 62, (t) => 15 * Math.sin(Math.PI * (0.06 + t * 0.72)) ** 0.8);
  b.fillRect(MIDDLE - 15, 17, 30, 2, 0);
  b.disc(MIDDLE, 31, 8, 0).disc(MIDDLE, 31, 5);
  b.fillRect(MIDDLE - 1, 48, 2, 12, 0);
  b.fillRect(MIDDLE - 8, 64, 16, 3);
  for (const [x, length] of [
    [-7, 7],
    [-4, 12],
    [-1, 16],
    [2, 12],
    [5, 7],
  ]) {
    b.fillRect(MIDDLE + x, 69, 2, length);
  }
  return b;
}

export function whale(): Bitmap {
  const b = canvas();
  oval(b, 34, 54, 34, 20);
  b.fillRect(0, 62, PICTURE_SIDE, 14, 0);
  oval(b, 34, 58, 34, 14);
  silhouette(b, 66, 38, 62, (t) => 4 + 9 * t);
  b.fillRect(74, 50, 10, 26, 0);
  oval(b, 60, 31, 9, 6);
  oval(b, 75, 31, 9, 6);
  b.fillRect(66, 22, 3, 8, 0);
  b.fillRect(64, 34, 7, 8);
  b.disc(15, 50, 3, 0).disc(16, 49, 1.2);
  for (let x = 6; x < 50; x += 5) b.fillRect(x, 64, 2, 10, 0);
  b.hline(2, 62, 50, 0);
  b.fillRect(27, 20, 2, 12);
  b.fillRect(20, 17, 7, 2).fillRect(17, 19, 3, 5);
  b.fillRect(29, 17, 7, 2).fillRect(36, 19, 3, 5);
  return b;
}

export function house(): Bitmap {
  const b = canvas();
  b.fillRect(58, 8, 9, 24);
  silhouette(b, MIDDLE, 6, 36, (t) => 3 + 37 * t);
  b.fillRect(9, 39, 66, 41);
  b.fillRect(36, 54, 14, 26, 0).fillRect(38, 56, 10, 24);
  b.fillRect(45, 67, 2, 2, 0);
  for (const x of [15, 56]) {
    b.fillRect(x, 50, 14, 14, 0);
    b.fillRect(x + 6, 50, 2, 14).fillRect(x, 56, 14, 2);
  }
  b.disc(MIDDLE, 25, 5, 0);
  b.hline(2, 82, 80).hline(2, 83, 80);
  return b;
}

export function cat(): Bitmap {
  const b = canvas();
  silhouette(b, 34, 34, 82, (t) => 9 + 15 * Math.sin((Math.PI / 2) * t));
  oval(b, 34, 24, 19, 15);
  silhouette(b, 22, 0, 16, (t) => 1 + 7 * t);
  silhouette(b, 46, 0, 16, (t) => 1 + 7 * t);
  b.disc(26, 23, 3.5, 0).disc(42, 23, 3.5, 0);
  b.fillRect(26, 21, 1, 5).fillRect(42, 21, 1, 5);
  b.fillRect(33, 29, 3, 2, 0).fillRect(34, 31, 1, 2, 0);
  b.vline(34, 64, 19, 0).vline(26, 72, 11, 0).vline(42, 72, 11, 0);
  b.ring(62, 64, 18, 12);
  b.fillRect(44, 46, 18, 30, 0).fillRect(44, 82, 40, 2, 0);
  silhouette(b, 34, 34, 82, (t) => 9 + 15 * Math.sin((Math.PI / 2) * t));
  b.vline(34, 64, 19, 0).vline(26, 72, 11, 0).vline(42, 72, 11, 0);
  b.fillRect(52, 76, 10, 6);
  b.disc(62, 49, 3);
  return b;
}
