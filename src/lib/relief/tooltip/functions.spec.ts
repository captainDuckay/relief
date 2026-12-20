import { drawTooltip } from './functions';

describe('tooltip', () => {
  const pointX = (b: ReturnType<typeof drawTooltip>) =>
    [...Array(b.width).keys()].find((x) => b.get(x, b.height - 1));

  it('points at the middle of the content for each alignment', () => {
    const centre = drawTooltip({ text: 'Keep', align: 'center', anchorWidth: 20 });
    const start = drawTooltip({ text: 'Keep', align: 'start', anchorWidth: 20 });
    const end = drawTooltip({ text: 'Keep', align: 'end', anchorWidth: 20 });
    expect(pointX(centre)).toBe(Math.floor(centre.width / 2));
    expect(pointX(start)).toBe(10);
    expect(pointX(end)).toBe(end.width - 10);
  });
});
