import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Page } from 'playwright';
import { PAINT_LOG_KEY } from '../../src/lib/relief/tiles/constants';
import type { PaintRecord } from '../../src/lib/relief/tiles/models';
import {
  BYTES_PER_CANVAS_PIXEL,
  CONTENT_TYPES,
  DONE_PHASES,
  LONG_TASKS_KEY,
  MAX_SETTLE_MS,
  POLL_MS,
  QUIET_MS,
  REMEASURE_ATTEMPTS,
  STORY_TIMEOUT_MS,
  SUCCESS_PHASES,
  VIEWPORT,
} from './constants';
import { compareReports, lowest, summarise } from './functions';
import type { PerfReport, StoryResult, StorySample } from './models';
import { readReport } from './report';
import type { StoryStatus } from './types';

interface IndexEntry {
  readonly id: string;
  readonly title: string;
  readonly name: string;
  readonly type: string;
}

const { values: args } = parseArgs({
  options: {
    storybook: { type: 'string', default: 'storybook-static' },
    out: { type: 'string', default: 'dist/perf/report.json' },
    filter: { type: 'string' },
    baseline: { type: 'string', default: '.perf-baseline/report.json' },
  },
});

function serve(root: string): Promise<Server> {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const file = resolve(root, `.${path.endsWith('/') ? `${path}index.html` : path}`);
    if (!file.startsWith(root + sep)) return void res.writeHead(403).end();
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        'content-type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
      });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

function commit(): string {
  if (process.env['GITHUB_SHA']) return process.env['GITHUB_SHA'];
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

async function waitForStory(page: Page): Promise<StoryStatus> {
  try {
    const handle = await page.waitForFunction(
      (done) => {
        const phase = (
          globalThis as { __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } } }
        ).__STORYBOOK_PREVIEW__?.currentRender?.phase;
        return phase && done.includes(phase) ? phase : false;
      },
      DONE_PHASES,
      { timeout: STORY_TIMEOUT_MS, polling: POLL_MS },
    );
    return SUCCESS_PHASES.includes(String(await handle.jsonValue())) ? 'ok' : 'error';
  } catch {
    return 'timeout';
  }
}

const paintCount = (page: Page): Promise<number> =>
  page.evaluate(
    (key) => (globalThis as unknown as Record<string, unknown[] | undefined>)[key]?.length ?? 0,
    PAINT_LOG_KEY,
  );

/** Waits for painting to stop, and says whether it did before the settle limit. */
async function waitForQuiet(page: Page): Promise<boolean> {
  const deadline = Date.now() + MAX_SETTLE_MS;
  let count = await paintCount(page);
  let quietSince = Date.now();
  while (Date.now() - quietSince < QUIET_MS) {
    if (Date.now() >= deadline) return false;
    await page.waitForTimeout(POLL_MS);
    const next = await paintCount(page);
    if (next !== count) {
      count = next;
      quietSince = Date.now();
    }
  }
  return true;
}

function sample(page: Page, settled: boolean): Promise<StorySample> {
  return page.evaluate(
    ({ key, longTasksKey, bytesPerPixel, settled }) => {
      const scope = globalThis as unknown as Record<string, unknown>;
      const paints = (scope[key] as PaintRecord[] | undefined) ?? [];
      const lastLit = new Map<Element, number>();
      for (const paint of paints) lastLit.set(paint.element, paint.litTiles);
      return {
        settled,
        paints: paints.map(({ owner, durationMs }) => ({ owner, durationMs })),
        tilesOnScreen: [...lastLit].reduce(
          (sum, [element, lit]) => sum + (element.isConnected ? lit : 0),
          0,
        ),
        canvasBytes: [...document.querySelectorAll('canvas')].reduce(
          (sum, c) => sum + c.width * c.height * bytesPerPixel,
          0,
        ),
        longTasksMs: (scope[longTasksKey] as number[] | undefined) ?? [],
      };
    },
    {
      key: PAINT_LOG_KEY,
      longTasksKey: LONG_TASKS_KEY,
      bytesPerPixel: BYTES_PER_CANVAS_PIXEL,
      settled,
    },
  );
}

async function measureStory(page: Page, base: string, entry: IndexEntry): Promise<StoryResult> {
  await page.goto(`${base}/iframe.html?viewMode=story&id=${encodeURIComponent(entry.id)}`);
  const status = await waitForStory(page);
  const settled = await waitForQuiet(page);
  const metrics = summarise(await sample(page, settled));
  return { id: entry.id, title: entry.title, name: entry.name, status, metrics };
}

const root = resolve(args.storybook);
const index = JSON.parse(await readFile(join(root, 'index.json'), 'utf8')) as {
  entries: Record<string, IndexEntry>;
};
const entries = Object.values(index.entries).filter(
  (e) => e.type === 'story' && (!args.filter || e.id.includes(args.filter)),
);

const server = await serve(root);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: VIEWPORT.width, height: VIEWPORT.height },
  deviceScaleFactor: VIEWPORT.deviceScaleFactor,
});
await context.addInitScript(
  ({ key, longTasksKey }) => {
    const scope = globalThis as unknown as Record<string, unknown>;
    scope[key] = [];
    const longTasks: number[] = [];
    scope[longTasksKey] = longTasks;
    new PerformanceObserver((list) => {
      for (const task of list.getEntries()) longTasks.push(task.duration);
    }).observe({ type: 'longtask', buffered: true });
  },
  { key: PAINT_LOG_KEY, longTasksKey: LONG_TASKS_KEY },
);
const page = await context.newPage();

const stories: Record<string, StoryResult> = {};
const started = Date.now();
for (const [i, entry] of entries.entries()) {
  const result = await measureStory(page, base, entry);
  stories[entry.id] = result;
  const m = result.metrics;
  console.log(
    `[${i + 1}/${entries.length}] ${entry.id}: ${result.status}${m.settled ? '' : ' (animates)'}, ${m.paints} paints, ${m.paintMs} ms, ${m.canvasMiB} MiB`,
  );
}

const report: PerfReport = {
  version: 1,
  commit: commit(),
  createdAt: new Date().toISOString(),
  browser: `Chromium ${browser.version()}`,
  stories,
};

const baseline = await readReport(args.baseline);
for (let attempt = 1; baseline && attempt <= REMEASURE_ATTEMPTS; attempt++) {
  const flagged = new Set(compareReports(baseline, report).flags.map((flag) => flag.story.id));
  if (!flagged.size) break;
  console.log(`Measuring ${flagged.size} flagged stories again (attempt ${attempt})`);
  for (const entry of entries.filter((e) => flagged.has(e.id))) {
    const again = await measureStory(page, base, entry);
    if (again.status !== 'ok') continue;
    const story = stories[entry.id]!;
    stories[entry.id] = { ...story, metrics: lowest(story.metrics, again.metrics) };
  }
}

await browser.close();
server.close();

const out = resolve(args.out);
await mkdir(dirname(out), { recursive: true });
await writeFile(out, `${JSON.stringify(report, null, 2)}\n`);
console.log(
  `Measured ${entries.length} stories in ${Math.round((Date.now() - started) / 1000)} s: ${out}`,
);
