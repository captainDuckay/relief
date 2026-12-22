// How much of the library a Stage shows as Chromium does: every drawing on the showcase page, by component.
// usage: coverage.mjs <desk.js of build.mjs --showcase> <ng build> <out dir>
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { chromium } from '../../../node_modules/playwright/index.mjs';
import { NOW } from './scenes.mjs';
import { readPng, writePng } from './png.mjs';

const [desk, root, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const [width, height, dpr] = [1280, 7000, 2];

/** Every drawing in document order: whose it is, and where. Runs in both worlds. */
const survey = (document) => {
  const names = (el) => el.getAttributeNames?.() ?? [...el.attrs.keys()];
  const ours = (el) =>
    (el.localName.startsWith('rl-') &&
      !['rl-tiles', 'rl-text', 'rl-icon'].includes(el.localName)) ||
    names(el).some((a) => /^rl[A-Z-]/i.test(a));
  return [...document.querySelectorAll('rl-tiles')]
    .map((el) => {
      let owner = el.parentElement;
      while (owner && !ours(owner)) owner = owner.parentElement;
      const name = owner?.localName.startsWith('rl-')
        ? owner.localName
        : owner && names(owner).find((a) => /^rl/i.test(a));
      const b = el.getBoundingClientRect();
      return {
        name: (name ?? el.parentElement.localName).toLowerCase(),
        x: b.x,
        y: b.y,
        w: b.width,
        h: b.height,
      };
    })
    .filter((b) => b.w && b.h);
};

// ---------------------------------------------------------------- Chromium
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const server = createServer((q, r) => {
  const p = new URL(q.url, 'http://x').pathname;
  const f = join(root, p === '/' ? 'index.html' : p);
  if (!existsSync(f)) return r.writeHead(404).end();
  r.setHeader('content-type', T[extname(f)] ?? 'application/octet-stream');
  r.end(readFileSync(f));
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: dpr,
  reducedMotion: 'reduce',
});
await page.clock.install({ time: new Date(NOW) });
await page.goto(`http://localhost:${server.address().port}/`);
for (let i = 0; i < 10; i++) {
  await page.clock.runFor(400);
  await page.waitForTimeout(100);
}
const theirs = await page.evaluate(`(${String(survey)})(document)`);
// In parts: in one picture this tall, Chromium sometimes leaves out the paper of a card.
const PART = 1000;
const a = new Uint8Array(width * dpr * height * dpr * 4);
for (let y = 0; y < height; y += PART) {
  const part = await page.screenshot({ clip: { x: 0, y, width, height: PART } });
  a.set(readPng(part).rgba, y * dpr * width * dpr * 4);
}
writePng(join(out, 'chromium.png'), a, width * dpr, height * dpr);
await browser.close();
server.close();

// ---------------------------------------------------------------- Stage
const turn = () => new Promise((done) => setImmediate(done));
let now = 0;
const Real = Date;
globalThis.Date = class extends Real {
  constructor(...a) {
    if (a.length) super(...a);
    else super(NOW + now);
  }
  static now() {
    return NOW + now;
  }
};
const { Stage, boot } = await import(resolve(desk));
const stage = new Stage({ now: () => now });
stage.install(globalThis);
if (process.platform === 'darwin') globalThis.navigator.platform = 'MacIntel';
stage.resize(width, height, dpr);
boot(stage).catch((e) => console.log('failed:', e));
while (now < 4000) {
  const idle = stage.step();
  await turn();
  if (idle > 0) now += Math.min(idle, 4000 - now) || 1;
}
const mine = survey(stage.document);
writePng(join(out, 'stage.png'), stage.compositor.pixels, width * dpr, height * dpr);

// ---------------------------------------------------------------- the two compared
const b = stage.compositor.pixels;
const kinds = new Map();
const left = [...mine];
for (const t of theirs) {
  const kind = kinds.get(t.name) ?? { all: 0, placed: 0, same: 0, pixels: 0 };
  kinds.set(t.name, kind);
  kind.all++;
  const near = (m) => ['x', 'y', 'w', 'h'].every((k) => Math.abs(m[k] - t[k]) <= 0.6);
  const at = left.findIndex((m) => m.name === t.name && near(m));
  if (at < 0) continue;
  left.splice(at, 1);
  kind.placed++;
  const [x0, y0] = [Math.max(0, Math.round(t.x * dpr)), Math.max(0, Math.round(t.y * dpr))];
  const [x1, y1] = [
    Math.min(width * dpr, Math.round((t.x + t.w) * dpr)),
    Math.min(height * dpr, Math.round((t.y + t.h) * dpr)),
  ];
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const o = (y * width * dpr + x) * 4;
      const off = Math.max(...[0, 1, 2].map((c) => Math.abs(a[o + c] - b[o + c])));
      kind.pixels++;
      if (off <= 6) kind.same++;
    }
}
console.table(
  [...kinds].map(([component, k]) => ({
    component,
    drawings: k.all,
    'in place': k.placed,
    'same %': k.pixels ? ((k.same / k.pixels) * 100).toFixed(2) : '',
  })),
);
const sum = (f) => [...kinds.values()].reduce((n, k) => n + f(k), 0);
console.log(
  `${kinds.size} kinds, ${[...kinds.values()].filter((k) => k.placed === k.all).length} wholly in place;`,
  `${sum((k) => k.placed)} of ${sum((k) => k.all)} drawings in place, ${((sum((k) => k.same) / sum((k) => k.pixels)) * 100).toFixed(2)} % of their pixels the same`,
);
process.exit();
