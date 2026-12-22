// How long the library takes for its drawings, and how long the Rust port takes for the same ones as WebAssembly.
// usage: drawing.mjs <shared.wasm>. Prints microseconds: for all drawings, and for one window with its copy.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { drawWindowChrome } from '../../../../src/lib/relief/window/functions';
import { drawings, hash } from '../drawings';

const time = (rounds, f) => {
  const all = Array.from({ length: 15 }, () => {
    const t = performance.now();
    for (let i = 0; i < rounds; i++) f();
    return ((performance.now() - t) * 1000) / rounds;
  });
  return all.sort((a, b) => a - b)[7];
};
const window = {
  width: 419,
  height: 127,
  title: 'ada@relief: ~',
  active: true,
  minimizable: true,
  collapsed: false,
  closable: true,
  zoomable: true,
  resizable: true,
};
// Single characters are left out: Rust does not have the library's character set as a list.
const play = () => {
  let all = 0;
  drawings((name, b) => {
    if (!name.startsWith('glyph ')) all ^= hash(b);
  });
  return all >>> 0;
};
const typescript = [play(), time(20, play), time(500, () => drawWindowChrome(window))];

const file = readFileSync(process.argv[2]);
const { instance } = await WebAssembly.instantiate(file);
const wasm = instance.exports;
const own = new Uint8Array(419 * 127);
const wasmWindow = () => {
  const at = wasm.window(419, 127, true);
  own.set(new Uint8Array(wasm.memory.buffer, at, own.length));
};
const webassembly = [wasm.play(1) >>> 0, time(20, () => wasm.play(1)), time(500, wasmWindow)];

const line = ([h, all, one]) => `${h} ${all.toFixed(1)} ${one.toFixed(2)}`;
console.log(`typescript ${line(typescript)}\nwasm ${line(webassembly)}`);
console.log(`wasm size ${file.length}, gzipped ${gzipSync(file).length}`);
