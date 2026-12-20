import type { MetricRule } from './models';

/** Every story renders at this size, so canvas memory compares exactly between runs. */
export const VIEWPORT = { width: 1280, height: 800, deviceScaleFactor: 2 } as const;

/** How long a story and its play function may take before it is reported as timed out. */
export const STORY_TIMEOUT_MS = 15_000;
/** A story has settled once no tiles have painted for this long… */
export const QUIET_MS = 500;
/** …or once this long has passed since it finished, for stories that animate forever. */
export const MAX_SETTLE_MS = 4_000;
export const POLL_MS = 100;

/** Storybook's render phases once a story and its play function are done, failed or not. */
export const SUCCESS_PHASES = ['finished', 'completed'];
export const DONE_PHASES = [...SUCCESS_PHASES, 'errored', 'aborted', 'playErrored'];

/** Where the story page collects the durations of its long tasks. */
export const LONG_TASKS_KEY = '__reliefLongTasks';

/**
 * Memory and tiles on screen are exact once a story settles, so a small rise
 * is flagged. Times come from shared CI runners and wobble from run to run,
 * so only a large rise is.
 */
export const RULES: readonly MetricRule[] = [
  {
    metric: 'canvasMiB',
    label: 'Canvas memory',
    unit: ' MiB',
    minRatio: 1.1,
    minDelta: 0.5,
    settledOnly: true,
  },
  {
    metric: 'tilesOnScreen',
    label: 'Tiles on screen',
    unit: '',
    minRatio: 1.25,
    minDelta: 500,
    settledOnly: true,
  },
  {
    metric: 'paintMs',
    label: 'Total paint time',
    unit: ' ms',
    minRatio: 2,
    minDelta: 20,
    settledOnly: true,
  },
  {
    metric: 'averagePaintMs',
    label: 'Average paint',
    unit: ' ms',
    minRatio: 1.5,
    minDelta: 2,
    settledOnly: false,
  },
  {
    metric: 'slowestPaintMs',
    label: 'Slowest paint',
    unit: ' ms',
    minRatio: 1.5,
    minDelta: 8,
    settledOnly: false,
  },
];

/** GitHub shows at most ten warning annotations per step. */
export const MAX_ANNOTATIONS = 10;
/** Times a flagged story is measured again; only a rise that every attempt shows is reported. */
export const REMEASURE_ATTEMPTS = 2;
export const HEAVIEST_STORIES = 10;

export const BYTES_PER_MIB = 2 ** 20;
export const BYTES_PER_CANVAS_PIXEL = 4;

export const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};
