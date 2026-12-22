// Runs the desktop in QuickJS and times it. usage: qjs --script? qjs.mjs <desk.js>
import * as std from 'qjs:std';
import * as os from 'qjs:os';
const setT = os.setTimeout;
const real = () => (os.now ? os.now() / 1000 : performance.now());
const t0 = Date.now();
globalThis.queueMicrotask ??= (f) => void Promise.resolve().then(f);
const { Stage, boot } = await import(scriptArgs[1]);
const t1 = Date.now();
const start = Date.now();
const stage = new Stage({ now: () => Date.now() - start });
stage.install(globalThis);
stage.resize(1280, 800, 1);
const turn = () => new Promise((r) => setT(r, 0));
const run = async (ms) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const w = stage.step();
    await turn();
    if (w > 0) {
      if (Date.now() + w > end) break;
      os.sleep(Math.max(1, Math.floor(w)));
    }
  }
};
await boot(stage);
let first = 0;
while (!stage.presented) {
  stage.step();
  await turn();
}
first = Date.now();
console.log('load', t1 - t0, 'ms; first frame', first - t1, 'ms');
const rss = () => {
  try {
    const f = std.open('/proc/self/status', 'r');
    if (!f) return '';
    const m = /VmRSS:\s+(\d+)/.exec(f.readAsString());
    f.close();
    return m ? `rss ${(m[1] / 1024).toFixed(1)} MB` : '';
  } catch {
    return '';
  }
};
await run(1500);
const frame = async (name, fn) => {
  const n = stage.spent.frames;
  const a = Date.now();
  fn();
  stage.presented = false;
  let g = 0;
  while (!stage.presented && g++ < 500) {
    stage.step();
    await turn();
  }
  console.log(name.padEnd(12), Date.now() - a, 'ms', JSON.stringify(stage.spent), rss());
  await run(500);
};
await frame('sign-in', () => stage.click(358, 486));
for (const k of 'hey') {
  stage.press(k);
  await turn();
}
await run(200);
await frame('desktop', () => stage.press('Enter'));
await frame('hover', () => stage.pointerMove(972, 706));
await frame('menu', () => stage.click(98, 40));
await frame('close', () => stage.click(900, 160));
await frame('digit', () => stage.click(820, 412));
stage.pointerDown(880, 288);
let a = Date.now(),
  n = 20;
for (let i = 0; i < n; i++) {
  stage.pointerMove(880 - i * 6, 288 + i * 3);
  stage.presented = false;
  stage.step();
  await turn();
  while (!stage.presented) {
    stage.step();
    await turn();
  }
}
console.log(
  'drag',
  ((Date.now() - a) / n).toFixed(1),
  'ms/frame',
  JSON.stringify(stage.spent),
  rss(),
);
std.exit(0);
