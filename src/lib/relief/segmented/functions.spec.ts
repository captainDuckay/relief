import { arrowStep, segmentLayout } from './functions';

describe('segmented', () => {
  it('lays segments out one divider apart, with hit boxes that tile the pill', () => {
    const layout = segmentLayout([
      { value: 'a', label: 'Day' },
      { value: 'b', label: 'Week' },
    ]);
    expect(layout.xs[1]).toBe(layout.xs[0] + layout.widths[0] + 1);
    expect(layout.total).toBe(layout.widths[0] + layout.widths[1] + 1);
    expect(layout.boxes[1].left).toBeGreaterThan(layout.boxes[0].left + layout.boxes[0].width);
  });

  it('steps forward on right and down, back on left and up', () => {
    expect(['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Enter'].map(arrowStep)).toEqual([
      1, 1, -1, -1, 0,
    ]);
  });
});
