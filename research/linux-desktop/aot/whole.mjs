// The entire desktop as one program without a host: signs in, opens a menu, prints a hash of the pixels.
import { Stage, boot } from 'desk';
let now = 0;
const stage = new Stage({ now: () => now });
stage.install(globalThis);
stage.resize(1280, 800, 1);
const RealDate = Date;
const hash = () => {
  let h = 2166136261;
  const p = stage.compositor.pixels;
  for (let i = 0; i < p.length; i++) h = Math.imul(h ^ p[i], 16777619);
  return h >>> 0;
};
async function run(ms) {
  const end = now + ms;
  for (;;) {
    const w = stage.step();
    for (let i = 0; i < 12; i++) null;
    if (w === 0) continue;
    if (now + w > end) {
      now = end;
      return;
    }
    now += Math.max(w, 0.1);
  }
}
async function main() {
  const t = RealDate.now();
  console.log('booting');
  await boot(stage);
  await run(1500);
  console.log('lock ' + hash() + ' ' + (RealDate.now() - t) + ' ms');
  stage.click(358, 486);
  await run(300);
  for (const k of 'hey') {
    stage.press(k);
    await run(20);
  }
  stage.press('Enter');
  await run(1500);
  console.log('desktop ' + hash() + ' ' + (RealDate.now() - t) + ' ms');
  stage.click(98, 40);
  await run(800);
  const u = RealDate.now();
  console.log('menu ' + hash() + ' ' + (u - t) + ' ms');
}
// A compiled program waits for more work unless it is told that there is none.
main()
  .then(() => globalThis.process?.exit?.(0))
  .catch((e) => {
    console.log('failed: ' + e);
    console.log(String(e && e.stack));
  });
