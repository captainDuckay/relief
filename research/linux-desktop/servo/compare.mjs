// Scores pictures against Chromium's, with the rule of score/stage.mjs. usage: compare.mjs <ref> <dir>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readPng, writePng } from '../score/png.mjs';
import { scenes } from '../score/scenes.mjs';
const [ref, dir] = process.argv.slice(2);
let total = 0;
const rows = [];
for (const { name } of scenes(1).SCENES) {
  if (!existsSync(join(dir, `${name}.png`))) continue;
  const a = readPng(join(ref, `${name}.png`)),
    b = readPng(join(dir, `${name}.png`));
  let same = 0,
    far = 0;
  const n = a.rgba.length / 4;
  const diff = new Uint8Array(a.rgba.length).fill(255);
  for (let i = 0; i < n; i++) {
    let m = 0;
    for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.rgba[i * 4 + c] - b.rgba[i * 4 + c]));
    if (m <= 6) same++;
    else diff[i * 4 + 1] = diff[i * 4 + 2] = Math.max(0, 200 - m * 2);
    if (m > 40) far++;
  }
  writePng(join(dir, `${name}.diff.png`), diff, a.width ?? 1280, a.height ?? 800);
  const p = JSON.parse(readFileSync(join(ref, `${name}.json`))),
    q = JSON.parse(readFileSync(join(dir, `${name}.json`)));
  const off = p.filter((r, i) => {
    const s = q[i];
    return (
      !s || s.owner !== r.owner || ['x', 'y', 'w', 'h'].some((k) => Math.abs(r[k] - s[k]) > 0.6)
    );
  });
  if (process.env.WRONG)
    for (const r of off.slice(0, +process.env.WRONG)) console.log(name, r, q[p.indexOf(r)]);
  total += (same / n) * 100;
  rows.push({
    scene: name,
    'same %': ((same / n) * 100).toFixed(2),
    'far off %': ((far / n) * 100).toFixed(2),
    'placed right': `${p.length - off.length}/${p.length}`,
  });
}
console.table(rows);
console.log('mean', (total / rows.length).toFixed(2));
