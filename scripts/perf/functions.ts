import { BYTES_PER_MIB, HEAVIEST_STORIES, MAX_ANNOTATIONS, RULES } from './constants';
import type {
  Comparison,
  Flag,
  MetricRule,
  PerfReport,
  StoryMetrics,
  StoryResult,
  StorySample,
} from './models';

const round = (value: number, digits = 1): number => Number(value.toFixed(digits));

export function summarise(sample: StorySample): StoryMetrics {
  const paintMsByComponent: Record<string, number> = {};
  for (const paint of sample.paints) {
    paintMsByComponent[paint.owner] = (paintMsByComponent[paint.owner] ?? 0) + paint.durationMs;
  }
  const paintMs = sample.paints.reduce((sum, p) => sum + p.durationMs, 0);
  return {
    settled: sample.settled,
    paints: sample.paints.length,
    paintMs: round(paintMs),
    averagePaintMs: round(sample.paints.length ? paintMs / sample.paints.length : 0, 2),
    slowestPaintMs: round(Math.max(0, ...sample.paints.map((p) => p.durationMs))),
    tilesOnScreen: sample.tilesOnScreen,
    canvasMiB: round(sample.canvasBytes / BYTES_PER_MIB, 2),
    longestTaskMs: round(Math.max(0, ...sample.longTasksMs)),
    paintMsByComponent: Object.fromEntries(
      Object.entries(paintMsByComponent)
        .sort(([, a], [, b]) => b - a)
        .map(([owner, ms]) => [owner, round(ms)]),
    ),
  };
}

/** The lower of two measurements of one story, metric by metric. */
export function lowest(a: StoryMetrics, b: StoryMetrics): StoryMetrics {
  const fastest = a.paintMs <= b.paintMs ? a : b;
  return {
    settled: a.settled && b.settled,
    paints: Math.min(a.paints, b.paints),
    paintMs: fastest.paintMs,
    averagePaintMs: Math.min(a.averagePaintMs, b.averagePaintMs),
    slowestPaintMs: Math.min(a.slowestPaintMs, b.slowestPaintMs),
    tilesOnScreen: Math.min(a.tilesOnScreen, b.tilesOnScreen),
    canvasMiB: Math.min(a.canvasMiB, b.canvasMiB),
    longestTaskMs: Math.min(a.longestTaskMs, b.longestTaskMs),
    paintMsByComponent: fastest.paintMsByComponent,
  };
}

export function exceeds(rule: MetricRule, baseline: number, current: number): boolean {
  return current - baseline >= rule.minDelta && current >= baseline * rule.minRatio;
}

/** Only stories measured cleanly in both runs are compared; a timed-out run proves nothing. */
export function compareReports(baseline: PerfReport, current: PerfReport): Comparison {
  const flags: Flag[] = [];
  const added: StoryResult[] = [];
  const failed: StoryResult[] = [];
  for (const story of Object.values(current.stories)) {
    if (story.status !== 'ok') {
      failed.push(story);
      continue;
    }
    const before = baseline.stories[story.id];
    if (!before) {
      added.push(story);
      continue;
    }
    if (before.status !== 'ok') continue;
    const settled = before.metrics.settled && story.metrics.settled;
    for (const rule of RULES) {
      if (rule.settledOnly && !settled) continue;
      const base = before.metrics[rule.metric];
      const now = story.metrics[rule.metric];
      if (exceeds(rule, base, now)) flags.push({ story, rule, baseline: base, current: now });
    }
  }
  const removed = Object.values(baseline.stories).filter((s) => !current.stories[s.id]);
  flags.sort((a, b) => b.current / (b.baseline || 1) - a.current / (a.baseline || 1));
  return { flags, added, removed, failed };
}

const storyLabel = (story: StoryResult): string => `${story.title} › ${story.name}`;

const change = (baseline: number, current: number): string =>
  baseline > 0 ? `+${Math.round((current / baseline - 1) * 100)}%` : 'new';

const topComponent = (metrics: StoryMetrics): string => {
  const [owner, ms] = Object.entries(metrics.paintMsByComponent)[0] ?? [];
  return owner ? `\`${owner}\` ${ms} ms` : '–';
};

function flagRows(flags: readonly Flag[]): string[] {
  return [
    '| Story | Metric | Baseline | Now | Change | Most paint time |',
    '| --- | --- | ---: | ---: | ---: | --- |',
    ...flags.map(
      ({ story, rule, baseline, current }) =>
        `| ${storyLabel(story)} | ${rule.label} | ${baseline}${rule.unit} | ${current}${rule.unit} | ${change(baseline, current)} | ${topComponent(story.metrics)} |`,
    ),
  ];
}

function heaviestRows(report: PerfReport): string[] {
  const heaviest = Object.values(report.stories)
    .sort((a, b) => b.metrics.paintMs - a.metrics.paintMs)
    .slice(0, HEAVIEST_STORIES);
  return [
    '| Story | Paint time | Average paint | Slowest paint | Paints | Tiles on screen | Canvas memory | Most paint time |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
    ...heaviest.map((story) => {
      const m = story.metrics;
      const label = m.settled ? storyLabel(story) : `${storyLabel(story)} (animates)`;
      return `| ${label} | ${m.paintMs} ms | ${m.averagePaintMs} ms | ${m.slowestPaintMs} ms | ${m.paints} | ${m.settled ? m.tilesOnScreen : '–'} | ${m.canvasMiB} MiB | ${topComponent(m)} |`;
    }),
  ];
}

const storyList = (stories: readonly StoryResult[]): string[] =>
  stories.map((s) => `- ${storyLabel(s)}${s.error ? `: ${s.error}` : ''}`);

export function renderSummary(current: PerfReport, baseline?: PerfReport): string {
  const count = Object.keys(current.stories).length;
  const lines = ['## Performance report', ''];
  if (!baseline) {
    lines.push(
      `Measured ${count} stories. There is no baseline yet: \`main\` records one on its next run.`,
    );
    return [...lines, '', '### Heaviest stories', '', ...heaviestRows(current), ''].join('\n');
  }
  const { flags, added, removed, failed } = compareReports(baseline, current);
  lines.push(
    `Measured ${count} stories against \`${baseline.commit.slice(0, 7)}\` from ${baseline.createdAt.slice(0, 10)}: ` +
      (flags.length
        ? `**${new Set(flags.map((f) => f.story.id)).size} out of the ordinary.**`
        : 'nothing out of the ordinary.'),
    '',
    '> This report never fails the build. Memory and tiles on screen are exact, so they are flagged at ' +
      'a small rise; times come from a shared runner, so they are flagged only at a large one. ' +
      'Stories that animate forever are compared on average and slowest paint only.',
  );
  if (flags.length) lines.push('', '### Out of the ordinary', '', ...flagRows(flags));
  if (failed.length) lines.push('', '### Did not settle', '', ...storyList(failed));
  if (added.length) lines.push('', '### New stories', '', ...storyList(added));
  if (removed.length) lines.push('', '### Removed stories', '', ...storyList(removed));
  lines.push('', '### Heaviest stories', '', ...heaviestRows(current), '');
  return lines.join('\n');
}

/** GitHub workflow commands that put each flagged story's worst flag on the run's summary page. */
export function annotations(current: PerfReport, baseline?: PerfReport): string[] {
  if (!baseline) return [];
  const worstPerStory = new Map<string, Flag>();
  for (const flag of compareReports(baseline, current).flags) {
    if (!worstPerStory.has(flag.story.id)) worstPerStory.set(flag.story.id, flag);
  }
  return [...worstPerStory.values()]
    .slice(0, MAX_ANNOTATIONS)
    .map(
      ({ story, rule, baseline: base, current: now }) =>
        `::warning title=Performance: ${rule.label}::${storyLabel(story)} went from ${base}${rule.unit} to ${now}${rule.unit} (${change(base, now)}).`,
    );
}
