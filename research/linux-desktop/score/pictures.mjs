// Scores pictures of the scenes against Chromium's, by the rule of `stage.mjs`. usage: pictures.mjs <ref dir> <dir>
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { scenes } from './scenes.mjs';
import { readPng } from './png.mjs';

const [ref, dir] = process.argv.slice(2);
const scores = [];
for (const { name } of scenes(1).SCENES) {
  const file = join(dir, `${name}.png`);
  if (!existsSync(file)) continue;
  const [a, b] = [join(ref, `${name}.png`), file].map((f) => readPng(f).rgba);
  let same = 0;
  for (let o = 0; o < a.length; o += 4)
    if ([0, 1, 2].every((c) => Math.abs(a[o + c] - b[o + c]) <= 6)) same++;
  scores.push((same / (a.length / 4)) * 100);
  console.log(name.padEnd(14), scores.at(-1).toFixed(2));
}
console.log(
  `${scores.length} scenes, ${(scores.reduce((n, s) => n + s, 0) / scores.length).toFixed(2)} %`,
);
