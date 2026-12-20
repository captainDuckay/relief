import { appendFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { annotations, renderSummary } from './functions';
import { readReport } from './report';

const { values: args } = parseArgs({
  options: {
    baseline: { type: 'string', default: '.perf-baseline/report.json' },
    current: { type: 'string', default: 'dist/perf/report.json' },
  },
});

const current = await readReport(args.current);
if (!current) {
  console.log(`::warning title=Performance report::No report at ${args.current}`);
} else {
  const baseline = await readReport(args.baseline);
  const summary = renderSummary(current, baseline);
  const summaryFile = process.env['GITHUB_STEP_SUMMARY'];
  if (summaryFile) await appendFile(summaryFile, summary);
  else console.log(summary);
  for (const line of annotations(current, baseline)) console.log(line);
}
