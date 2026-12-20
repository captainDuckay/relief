import type { MetricName, StoryStatus } from './types';

export interface StoryMetrics {
  /** Whether painting stopped before the settle limit; stories that animate forever never do. */
  readonly settled: boolean;
  readonly paints: number;
  /** Time spent painting tiles, summed over every paint. */
  readonly paintMs: number;
  readonly averagePaintMs: number;
  readonly slowestPaintMs: number;
  /** Lit tiles on the page once settled, independent of the machine's speed. */
  readonly tilesOnScreen: number;
  /** Backing memory of every canvas on the page once the story has settled. */
  readonly canvasMiB: number;
  readonly longestTaskMs: number;
  /** Paint time per Relief component. */
  readonly paintMsByComponent: Readonly<Record<string, number>>;
}

export interface StoryResult {
  readonly id: string;
  readonly title: string;
  readonly name: string;
  readonly status: StoryStatus;
  readonly error?: string;
  readonly metrics: StoryMetrics;
}

export interface PerfReport {
  readonly version: 1;
  readonly commit: string;
  readonly createdAt: string;
  readonly browser: string;
  readonly stories: Readonly<Record<string, StoryResult>>;
}

/** When a metric counts as out of the ordinary: it must grow by both the ratio and the delta. */
export interface MetricRule {
  readonly metric: MetricName;
  readonly label: string;
  readonly unit: string;
  readonly minRatio: number;
  readonly minDelta: number;
  /** Compare only stories that settled in both runs: the metric depends on how many frames ran. */
  readonly settledOnly: boolean;
}

export interface Flag {
  readonly story: StoryResult;
  readonly rule: MetricRule;
  readonly baseline: number;
  readonly current: number;
}

export interface Comparison {
  readonly flags: readonly Flag[];
  readonly added: readonly StoryResult[];
  readonly removed: readonly StoryResult[];
  readonly failed: readonly StoryResult[];
}

/** A paint as it leaves the story page, without its element. */
export interface PaintSample {
  readonly owner: string;
  readonly durationMs: number;
}

/** What a story page has collected by the time it settles. */
export interface StorySample {
  readonly settled: boolean;
  readonly paints: readonly PaintSample[];
  readonly tilesOnScreen: number;
  readonly canvasBytes: number;
  readonly longTasksMs: readonly number[];
}
