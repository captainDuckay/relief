/** Codes longer than this are easier to read in two halves. */
const LONGEST_UNBROKEN = 4;

/** "482913" as "482 913". */
export function spacedCode(code: string): string {
  if (code.length <= LONGEST_UNBROKEN) return code;
  const half = Math.ceil(code.length / 2);
  return `${code.slice(0, half)} ${code.slice(half)}`;
}
