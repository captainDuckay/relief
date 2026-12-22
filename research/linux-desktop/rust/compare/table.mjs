// The medians of the runs `session.sh` wrote, as a Markdown table. usage: table.mjs <dir> <name…>
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const [dir, ...names] = process.argv.slice(2);
const runs = names.map((name) =>
  readdirSync(dir)
    .filter((f) => f.startsWith(`${name}-`) && /^\d+\.txt$/.test(f.slice(name.length + 1)))
    .map(
      (f) =>
        new Map(
          readFileSync(join(dir, f), 'utf8')
            .trim()
            .split('\n')
            .map((l) => l.split('\t')),
        ),
    ),
);
const median = (all) => all.sort((a, b) => a - b)[all.length >> 1];
const rows = new Set(runs.flat().flatMap((run) => [...run.keys()]));
console.log(`| | ${names.join(' | ')} |\n| --- |${' --- |'.repeat(names.length)}`);
for (const row of rows) {
  const cells = runs.map((all) => {
    const numbers = all.filter((run) => run.has(row)).map((run) => Number(run.get(row)));
    if (!numbers.length) return '';
    return `${median(numbers)} (${Math.min(...numbers)}–${Math.max(...numbers)})`;
  });
  console.log(`| ${row} | ${cells.join(' | ')} |`);
}
