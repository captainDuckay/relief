// Times tiles.frag on this machine's GPU, through WebGL. usage: node rust/gpu.mjs (from research/linux-desktop)
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const shader = readFileSync(new URL('./desk/src/tiles.frag', import.meta.url), 'utf8')
  .replace('//_DEFINES_', '')
  .replace('#version 100', '');
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
const result = await page.evaluate((frag) => {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: false });
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const program = gl.createProgram();
  const add = (kind, source) => {
    const s = gl.createShader(kind);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  };
  add(
    gl.VERTEX_SHADER,
    'attribute vec2 p; varying vec2 v_coords; void main() { v_coords = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }',
  );
  add(gl.FRAGMENT_SHADER, frag);
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const set = (name, ...v) => gl[`uniform${v.length}f`](gl.getUniformLocation(program, name), ...v);
  // Without blending, Apple's GPU shades only the last of the opaque screens drawn over each other.
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const out = { gpu: gl.getParameter(info.UNMASKED_RENDERER_WEBGL) };
  for (const [w, h, device] of [
    [1920, 1080, 4],
    [2560, 1600, 6],
    [3840, 2160, 6],
  ]) {
    [canvas.width, canvas.height] = [w, h];
    gl.viewport(0, 0, w, h);
    const [cw, ch] = [Math.ceil(w / device), Math.ceil(h / device)];
    // Half of the tiles lit is far more ink than a desktop has.
    const texels = new Uint8Array(cw * ch * 4).map((_, i) =>
      i % 4 === 0 ? Math.random() * 2 : i % 4 === 1 ? 1 : 0,
    );
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cw, ch, 0, gl.RGBA, gl.UNSIGNED_BYTE, texels);
    for (const side of ['MIN_FILTER', 'MAG_FILTER'])
      gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${side}`], gl.NEAREST);
    for (const side of ['WRAP_S', 'WRAP_T'])
      gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${side}`], gl.CLAMP_TO_EDGE);
    (set('alpha', 1),
      set('cells', cw, ch),
      set('device', device),
      set('tile', 0, 1 - 1 / device, 0));
    (set('near', 0.1, 0.32, 0.275, 0.46), set('far', 0.15, 0.6, 0.55, 0.23));
    (set('top', 0.57, 0.03, -0.1), set('bottom', 0.45, 0.03, -0.1), set('gradient', 0, h));
    (set('ink', 0.5, 0.5, 0.5),
      set('quiet', 0.6, 0.6, 0.6),
      set('shade', 0.07, 0.02, 0.18),
      set('night', 0),
      set('bevel', 0, 1, 1, 1));
    const pixel = new Uint8Array(4);
    const draw = (n) => {
      const t = performance.now();
      for (let i = 0; i < n; i++) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return performance.now() - t;
    };
    draw(20);
    const runs = Array.from({ length: 9 }, () => (draw(120) - draw(20)) / 100).sort(
      (a, b) => a - b,
    );
    out[`${w}x${h}`] =
      `${runs[4].toFixed(2)} ms per full screen (${runs[0].toFixed(2)}-${runs[8].toFixed(2)}), GL error ${gl.getError()}`;
  }
  return out;
}, shader);
console.log(result);
await browser.close();
