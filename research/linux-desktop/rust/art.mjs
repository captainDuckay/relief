// Turns the library's glyphs and icons into Rust: node rust/art.mjs > rust/relief/src/art.rs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const core = join(dirname(fileURLToPath(import.meta.url)), '../../../src/lib/relief/core');
function table(file, name, type) {
  const src = readFileSync(join(core, file), 'utf8');
  const at = src.indexOf(`const ${name}`);
  const open = src.indexOf('{', src.indexOf('=', at));
  const close = src.indexOf('\n}', open);
  const rows = new Function(`return ${src.slice(open, close + 2)}`)();
  const lines = Object.entries(rows).map(([k, v]) => `    (${type(k)}, &${JSON.stringify(v)}),`);
  return lines.join('\n');
}
const char = (k) => `'${k === "'" || k === '\\' ? '\\' + k : k}'`;
console.log(`//! Generated from core/font.ts and core/icons.ts by art.mjs. Do not edit.
#![cfg_attr(rustfmt, rustfmt_skip)]
pub const GLYPHS: &[(char, &[&str])] = &[
${table('font.ts', 'GLYPHS', char)}
];
pub const ICONS: &[(&str, &[&str])] = &[
${table('icons.ts', 'ICONS', JSON.stringify)}
];`);
