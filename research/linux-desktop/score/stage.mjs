// Renders every scene on the stage and scores it against Chromium. usage: stage.mjs <desk.js> <ref dir> <out dir> [dpr]
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { NOW, scenes } from './scenes.mjs';
import { readPng, writePng } from './png.mjs';
const [desk, ref, out, dpr = '1'] = process.argv.slice(2);
const { SCENES, SIZE } = scenes(Number(dpr));
mkdirSync(out, { recursive: true });
const real = performance.now.bind(performance),
  started = real();
const nextTurn = setImmediate;
let now = 0;
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...a) {
    if (a.length) super(...a);
    else super(NOW + now);
  }
  static now() {
    return NOW + now;
  }
};
// FULL=1 styles and lays out the whole page for every change.
const { Stage, boot, kernels } = await import(resolve(desk));
// KERNELS=<library> runs the compiled pixel loops instead of the TypeScript ones.
if (process.env.KERNELS?.endsWith('.wasm'))
  (await import('../kernels/wasm.mjs')).useWasm(kernels, process.env.KERNELS);
else if (process.env.KERNELS)
  (await import('../kernels/native.mjs')).useNative(kernels, process.env.KERNELS);
const stage = new Stage({ now: () => now });
stage.install(globalThis);
if (process.env.FULL) stage.shortcuts = false;
if (process.platform === 'darwin') globalThis.navigator.platform = 'MacIntel';
stage.resize(SIZE.width, SIZE.height, Number(dpr));
// CHECK=1 repaints every frame from nothing as well, and demands the same pixels.
let checked = 0,
  unequal = 0,
  touchedPx = 0;
if (process.env.CHECK)
  stage.painted = () => {
    const c = stage.compositor;
    const partial = c.pixels.slice();
    const { damage } = c;
    for (const d of damage) touchedPx += (d[2] - d[0]) * (d[3] - d[1]);
    c.forget();
    c.paint(stage.root, stage.document.topLayer);
    checked++;
    let bad = 0;
    let at = -1;
    for (let i = 0; i < partial.length; i++)
      if (partial[i] !== c.pixels[i]) {
        bad++;
        if (at < 0) at = i >> 2;
      }
    if (bad) {
      unequal++;
      if (unequal < 5)
        console.log(
          'differs',
          bad,
          'at',
          at % c.width,
          Math.floor(at / c.width),
          JSON.stringify(damage),
        );
    }
  };
// HASH=1 prints one hash over the pixels of every frame.
let hash = 2166136261,
  frames = 0;
if (process.env.HASH)
  stage.painted = () => {
    const w = new Uint32Array(stage.compositor.pixels.buffer);
    frames++;
    for (let i = 0; i < w.length; i++) hash = Math.imul(hash ^ w[i], 16777619);
  };
const turn = () => new Promise((r) => nextTurn(r));
async function run(ms) {
  const end = now + ms;
  for (let guard = 0; guard < 20000; guard++) {
    const wait = stage.step();
    await turn();
    if (wait === 0) continue;
    if (now + wait > end) {
      now = end;
      return;
    }
    now += Math.max(wait, 0.1);
  }
  throw new Error('never settles');
}
await boot(stage).catch((e) => {
  console.error(e);
  process.exit(1);
});
await run(3200);
const bootMs = real() - started;
let total = 0;
const rows = [];
for (const s of SCENES) {
  const t = real();
  for (const [op, a, c, d, e] of s.steps) {
    if (op === 'drag') {
      stage.pointerDown(a, c);
      await turn();
      for (let i = 1; i <= 4; i++) {
        stage.pointerMove(a + ((d - a) * i) / 4, c + ((e - c) * i) / 4);
        await turn();
      }
      stage.pointerUp(d, e);
    } else if (op === 'on') {
      const b = stage.document.querySelector(a).getBoundingClientRect();
      stage.click(b.x + b.width / 2, b.y + b.height / 2);
    } else if (op === 'click') {
      stage.click(a, c);
    } else if (op === 'dblclick') {
      stage.click(a, c);
      stage.click(a, c);
    } else if (op === 'type') {
      for (const k of a) {
        stage.press(k);
        await turn();
      }
    } else if (op === 'key') stage.press(a);
    else if (op === 'move') stage.pointerMove(a, c);
    await run(50);
  }
  await run(1600);
  const { width: w, height: h, pixels } = stage.compositor;
  writePng(join(out, `${s.name}.png`), pixels, w, h);
  const file = join(ref, `${s.name}.png`);
  if (!existsSync(file)) continue;
  const r = readPng(file).rgba;
  const diff = new Uint8Array(w * h * 4);
  let same = 0,
    sum = 0,
    off = 0;
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    let m = 0;
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(pixels[o + c] - r[o + c]);
      sum += d;
      if (d > m) m = d;
    }
    if (m <= 6) same++;
    if (m > 40) off++;
    const v = m <= 6 ? 255 : Math.max(0, 200 - m * 2);
    diff[o] = m <= 6 ? 255 : 255;
    diff[o + 1] = v;
    diff[o + 2] = v;
    diff[o + 3] = 255;
  }
  writePng(join(out, `${s.name}.diff.png`), diff, w, h);
  const mine = stage.document
    .querySelectorAll('rl-tiles')
    .map((e) => {
      const q = e.getBoundingClientRect();
      return {
        owner: e.parentElement.localName + '.' + e.parentElement.className,
        x: q.x,
        y: q.y,
        w: q.width,
        h: q.height,
      };
    })
    .filter((q) => q.w);
  const theirs = JSON.parse(readFileSync(join(ref, `${s.name}.json`), 'utf8'));
  const key = (q) => `${q.owner}|${q.w}|${q.h}`;
  let wrong = [];
  const n = Math.max(mine.length, theirs.length);
  for (let i = 0; i < n; i++) {
    const a = mine[i],
      b = theirs[i];
    if (
      !a ||
      !b ||
      Math.abs(a.x - b.x) > 0.6 ||
      Math.abs(a.y - b.y) > 0.6 ||
      Math.abs(a.w - b.w) > 0.6 ||
      Math.abs(a.h - b.h) > 0.6
    )
      wrong.push([
        i,
        b && `${b.owner} ${b.x.toFixed(1)},${b.y.toFixed(1)} ${b.w}x${b.h}`,
        a && `${a.owner} ${a.x.toFixed(1)},${a.y.toFixed(1)} ${a.w}x${a.h}`,
      ]);
  }
  const score = (same / (w * h)) * 100;
  total += score;
  rows.push({
    scene: s.name,
    'same %': score.toFixed(3),
    'far off px': off,
    'mean diff': (sum / (w * h * 3)).toFixed(3),
    'placed right': `${n - wrong.length}/${n}`,
    ms: Math.round(real() - t),
  });
  if (process.env.WRONG)
    for (const x of wrong.slice(0, Number(process.env.WRONG)))
      console.log(s.name, '\n   chromium', x[1], '\n   stage   ', x[2]);
}
if (checked)
  console.log(
    `${checked} frames checked, ${unequal} unlike a full repaint, ${((touchedPx * 100) / (checked * SIZE.width * SIZE.height * dpr * dpr)).toFixed(1)}% of the screen repainted on average`,
  );
if (frames) console.log(`hash ${hash >>> 0} over ${frames} frames`);
console.table(rows);
console.log(
  'score',
  (total / SCENES.length).toFixed(3),
  'boot ms',
  Math.round(bootMs),
  'spent',
  JSON.stringify(stage.spent),
);
process.exit(0);
