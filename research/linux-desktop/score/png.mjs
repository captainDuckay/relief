import { deflateSync, inflateSync, crc32 } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
export function writePng(path, rgba, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++)
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const chunk = (t, d) => {
    const b = Buffer.concat([Buffer.from(t), d]);
    const l = Buffer.alloc(4);
    l.writeUInt32BE(d.length);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc32(b));
    return Buffer.concat([l, b, c]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  writeFileSync(
    path,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', head),
      chunk('IDAT', deflateSync(raw)),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}
export function readPng(file) {
  const f = typeof file === 'string' ? readFileSync(file) : file;
  let i = 8,
    w = 0,
    h = 0,
    type = 0;
  const parts = [];
  while (i < f.length) {
    const n = f.readUInt32BE(i),
      t = f.toString('latin1', i + 4, i + 8),
      d = f.subarray(i + 8, i + 8 + n);
    if (t === 'IHDR') {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
      type = d[9];
    }
    if (t === 'IDAT') parts.push(d);
    i += n + 12;
  }
  const c = type === 6 ? 4 : 3,
    raw = inflateSync(Buffer.concat(parts)),
    s = w * c,
    out = new Uint8Array(w * h * 4),
    cur = new Uint8Array(s),
    prev = new Uint8Array(s);
  for (let y = 0; y < h; y++) {
    const o = y * (s + 1),
      f0 = raw[o];
    for (let x = 0; x < s; x++) {
      const a = x >= c ? cur[x - c] : 0,
        b = prev[x],
        q = x >= c ? prev[x - c] : 0;
      let p = 0;
      if (f0 === 1) p = a;
      else if (f0 === 2) p = b;
      else if (f0 === 3) p = (a + b) >> 1;
      else if (f0 === 4) {
        const e = a + b - q,
          pa = Math.abs(e - a),
          pb = Math.abs(e - b),
          pc = Math.abs(e - q);
        p = pa <= pb && pa <= pc ? a : pb <= pc ? b : q;
      }
      cur[x] = raw[o + 1 + x] + p;
    }
    for (let x = 0; x < w; x++) {
      out[(y * w + x) * 4] = cur[x * c];
      out[(y * w + x) * 4 + 1] = cur[x * c + 1];
      out[(y * w + x) * 4 + 2] = cur[x * c + 2];
      out[(y * w + x) * 4 + 3] = 255;
    }
    prev.set(cur);
  }
  return { w, h, rgba: out };
}
