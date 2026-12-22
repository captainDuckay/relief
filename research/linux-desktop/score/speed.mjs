// Times what moving the mouse costs on the stage. No pixels are painted. usage: speed.mjs <desk.js> [out.json]
// FULL=1 styles and lays out the whole page for every change.
// CHECK=1 does that beside it after every step, and demands the same styles and boxes.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [desk, out] = process.argv.slice(2);
const { Stage, boot } = await import(resolve(desk));
const real = performance.now.bind(performance);
const nextTurn = setImmediate;
const wait = () => new Promise((r) => nextTurn(r));
let now = 0;
const stage = new Stage({ now: () => now });
stage.install(globalThis);
if (process.env.FULL) stage.shortcuts = false;
stage.resize(1280, 800, 2);
const drop = () => {};
stage.compositor.sink = { begin: drop, fill: drop, tiles: drop, veil: drop, end: drop };
stage.compositor.foreign = () => false;

let checks = 0;
const wrong = new Map();
function check() {
  if (!process.env.CHECK) return;
  checks++;
  for (const d of stage.differences()) wrong.set(d, (wrong.get(d) ?? 0) + 1);
}
const costs = {};
let name = '';
/** Lets the page do what it wants for so long, and notes what each frame's worth of work took. */
async function run(ms, act) {
  const end = now + ms;
  let spent = 0;
  const timed = (f) => {
    const t = real();
    const back = f();
    spent += real() - t;
    return back;
  };
  if (act) timed(act);
  for (let i = 0; i < 20000; i++) {
    const t = real();
    await wait();
    const micro = real() - t;
    spent += micro > 0.2 ? micro : 0;
    const idle = timed(() => stage.step());
    check();
    if (idle === 0) continue;
    if (now + idle > end) break;
    now += Math.max(idle, 0.1);
  }
  now = end;
  if (name) (costs[name] ??= []).push(spent);
}
async function glide(what, [x0, y0], [x1, y1], steps) {
  name = what;
  for (let i = 1; i <= steps; i++) {
    const [x, y] = [x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps];
    await run(16, () => stage.pointerMove(x, y));
  }
  name = '';
}
await boot(stage);
await run(3200);
stage.click(358, 486);
await run(1600);
for (const key of 'ada') (stage.press(key), await run(50));
stage.press('Enter');
await run(2500);
console.log(`${stage.document.querySelectorAll('*').length} elements`);
for (let i = 0; i < Number(process.env.TIMES ?? 5); i++) {
  await glide('along the dock', [973, 710], [300, 710], 60);
  await glide('along the dock', [300, 710], [973, 710], 60);
  await run(300, () => stage.pointerMove(640, 300));
  name = 'opening a menu';
  await run(16, () => stage.click(100, 40));
  name = '';
  await run(700);
  await glide('in a menu', [100, 60], [100, 240], 40);
  await glide('in a menu', [100, 240], [100, 60], 40);
  await run(700, () => stage.click(100, 40));
  const title = document.querySelector('rl-window .title').getBoundingClientRect();
  const [x, y] = [title.x + title.width / 2, title.y + title.height / 2];
  await run(100, () => stage.pointerDown(x, y));
  await glide('dragging a window', [x, y], [x + 200, y + 100], 40);
  await glide('dragging a window', [x + 200, y + 100], [x, y], 40);
  await run(300, () => stage.pointerUp(x, y));
}
/** Below this a move changed nothing. */
const IDLE = 0.15;
const table = {};
for (const [what, all] of Object.entries(costs)) {
  const s = all.filter((v) => v > IDLE).sort((a, b) => a - b);
  const at = (q) => Number(s[Math.min(s.length - 1, Math.floor(s.length * q))].toFixed(2));
  table[what] = {
    moves: all.length,
    'with work': s.length,
    'median ms': at(0.5),
    '95% ms': at(0.95),
    'worst ms': at(1),
    'all ms': Math.round(s.reduce((n, v) => n + v, 0)),
    'over 8 ms': s.filter((v) => v > 8).length,
  };
}
console.table(table);
if (process.env.CHECK) {
  console.log(`${checks} checks, ${wrong.size} differences`);
  for (const [d, n] of [...wrong].slice(0, 40)) console.log(`${n}x ${d}`);
}
if (out) writeFileSync(out, JSON.stringify(table));
process.exit(0);
