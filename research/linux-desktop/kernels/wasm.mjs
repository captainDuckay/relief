// Puts the pixel loops compiled to WebAssembly in the place of the TypeScript ones, for a browser or a
// JIT-less engine with Wasm. Arrays are copied into its memory and back, which a real port would not do.
import { readFileSync } from 'node:fs';

const WRITES = { shade: [0], ink: [0], veil: [0], lay: [0, 1], blur: [0, 1], settle: [0] };
export function useWasm(kernels, file) {
  const { exports } = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(file)), {
    env: { fmod: (a, b) => a % b },
  });
  const { memory, __heap_base: base } = exports;
  for (const [name, writes] of Object.entries(WRITES))
    kernels[name] = (...arrays) => {
      let end = base.value;
      const at = arrays.map((a) => {
        const p = (end + 15) & ~15;
        end = p + a.byteLength;
        return p;
      });
      if (end > memory.buffer.byteLength)
        memory.grow(Math.ceil((end - memory.buffer.byteLength) / 65536));
      const bytes = new Uint8Array(memory.buffer);
      arrays.forEach((a, i) =>
        bytes.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), at[i]),
      );
      exports[`kernel_${name}`](...at);
      for (const i of writes) {
        const a = arrays[i];
        new Uint8Array(a.buffer, a.byteOffset, a.byteLength).set(
          bytes.subarray(at[i], at[i] + a.byteLength),
        );
      }
    };
}
