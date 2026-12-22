// Puts the compiled pixel loops in the place of the TypeScript ones.
import { dlopen } from 'node:ffi';

const TAKES = { shade: 4, ink: 5, veil: 2, lay: 4, blur: 6, settle: 6 };
export function useNative(kernels, library) {
  const wanted = {};
  for (const [name, n] of Object.entries(TAKES))
    wanted[`kernel_${name}`] = { arguments: Array(n).fill('buffer'), return: 'void' };
  const { functions } = dlopen(library, wanted);
  // The last argument is always a Float64Array, which Porffor alpha-28 refuses (an off-by-one in its
  // range of typed arrays) but whose ArrayBuffer it takes.
  const { kernel_shade, kernel_ink, kernel_veil, kernel_lay, kernel_blur, kernel_settle } =
    functions;
  kernels.shade = (a, b, c, p) => kernel_shade(a, b, c, p.buffer);
  kernels.ink = (a, b, c, d, p) => kernel_ink(a, b, c, d, p.buffer);
  kernels.veil = (a, p) => kernel_veil(a, p.buffer);
  kernels.lay = (a, b, c, p) => kernel_lay(a, b, c, p.buffer);
  kernels.blur = (a, b, c, d, e, p) => kernel_blur(a, b, c, d, e, p.buffer);
  kernels.settle = (a, b, c, d, e, p) => kernel_settle(a, b, c, d, e, p.buffer);
}
