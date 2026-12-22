// Renders every scene in Chromium: the reference. usage: chromium.mjs <ng build> <out dir> [dpr]
import { chromium } from '../../../node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { NOW, scenes } from './scenes.mjs';
const [root, out, dpr = '1'] = process.argv.slice(2);
const { SCENES, SIZE } = scenes(Number(dpr));
mkdirSync(out, { recursive: true });
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const srv = createServer((q, r) => {
  let p = new URL(q.url, 'http://x').pathname;
  if (p === '/') p = '/index.html';
  const f = join(root, p);
  if (!existsSync(f)) {
    r.statusCode = 404;
    return r.end();
  }
  r.setHeader('content-type', T[extname(f)] ?? 'application/octet-stream');
  r.end(readFileSync(f));
}).listen(0);
const b = await chromium.launch();
const page = await b.newPage({
  viewport: SIZE,
  deviceScaleFactor: Number(dpr),
  reducedMotion: 'reduce',
});
page.on('pageerror', (e) => console.log('[err]', e.message));
await page.clock.install({ time: new Date(NOW) });
await page.goto(`http://localhost:${srv.address().port}/?page=os`);
const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await page.clock.runFor(400);
    await page.waitForTimeout(80);
  }
};
await settle();
await settle();
for (const s of SCENES) {
  for (const [op, a, c, d, e] of s.steps) {
    if (op === 'drag') {
      await page.mouse.move(a, c);
      await page.mouse.down();
      await page.mouse.move(d, e, { steps: 4 });
      await page.mouse.up();
    } else if (op === 'on') {
      const r = await page.evaluate((q) => {
        const b = document.querySelector(q).getBoundingClientRect();
        return [b.x + b.width / 2, b.y + b.height / 2];
      }, a);
      await page.mouse.click(...r);
    } else if (op === 'click') await page.mouse.click(a, c);
    else if (op === 'dblclick') await page.mouse.dblclick(a, c);
    else if (op === 'type') await page.keyboard.type(a);
    else if (op === 'key') await page.keyboard.press(a);
    else if (op === 'move') await page.mouse.move(a, c);
    await page.clock.runFor(50);
  }
  await settle();
  await page.screenshot({ path: join(out, `${s.name}.png`) });
  writeFileSync(
    join(out, `${s.name}.json`),
    JSON.stringify(
      await page.evaluate(() =>
        [...document.querySelectorAll('rl-tiles')]
          .map((e) => {
            const r = e.getBoundingClientRect();
            return {
              owner: e.parentElement.tagName.toLowerCase() + '.' + e.parentElement.className,
              x: r.x,
              y: r.y,
              w: r.width,
              h: r.height,
            };
          })
          .filter((r) => r.w),
      ),
    ),
  );
}
await b.close();
srv.close();
