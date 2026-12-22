// Stops the clock in a bundle, so that what different engines draw can be compared. usage: freeze.mjs <file>
import { readFileSync, writeFileSync } from 'node:fs';
const f = process.argv[2];
const src = readFileSync(f, 'utf8');
let n = 0;
writeFileSync(
  f,
  src.replace(/new Date(\(\))?(?![\w(])/g, () => (n++, 'new Date(1797933600000)')),
);
console.log('froze', n, 'clocks');
