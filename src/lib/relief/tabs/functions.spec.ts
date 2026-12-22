import { drawHoverTrack, drawTab, tabBars, tabIndexForKey } from './functions';

describe('tabs', () => {
  it('moves along the tabs with the arrow keys, wrapping round', () => {
    expect(tabIndexForKey('ArrowRight', 2, 3)).toBe(0);
    expect(tabIndexForKey('ArrowLeft', 0, 3)).toBe(2);
  });

  it('jumps to either end with Home and End', () => {
    expect(tabIndexForKey('Home', 1, 3)).toBe(0);
    expect(tabIndexForKey('End', 1, 3)).toBe(2);
  });

  it('ignores other keys and empty bars', () => {
    expect(tabIndexForKey('ArrowDown', 1, 3)).toBeNull();
    expect(tabIndexForKey('ArrowRight', -1, 0)).toBeNull();
  });

  it('places each bar where the active tab draws its own', () => {
    const tabs = [
      { id: 'today', label: 'Today', icon: 'sun' },
      { id: 'week', label: 'Week' },
    ] as const;
    const [first, second] = tabs.map((tab) => drawTab({ tab, active: true, focusVisible: false }));
    const barRow = first.height - 3;
    const [firstBar, secondBar] = tabBars(tabs);

    expect(first.get(firstBar.start - 1, barRow)).toBe(0);
    expect(first.get(firstBar.start, barRow)).toBe(1);
    expect(first.get(firstBar.end - 1, barRow)).toBe(1);
    expect(first.get(firstBar.end, barRow)).toBe(0);
    expect(second.get(secondBar.start - first.width, barRow)).toBe(1);
    expect(second.get(secondBar.end - 1 - first.width, barRow)).toBe(1);
  });

  it('leaves the active bar out of the hover track', () => {
    const active = { start: 4, end: 8 };
    const track = drawHoverTrack([{ start: 0, end: 2 }, active, { start: 10, end: 12 }], active);
    expect(Array.from(track.data)).toEqual([1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0]);
  });

  it('draws an empty hover track without tabs', () => {
    expect(drawHoverTrack([]).width).toBe(0);
  });
});
