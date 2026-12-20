import { viewMenu } from './functions';

describe('viewMenu', () => {
  it('checks the current pitch and the tilt', () => {
    const items = viewMenu(4, true);
    expect(items.filter((item) => item.checked).map((item) => item.value)).toEqual(['4', 'tilt']);
  });

  it('leaves the tilt unchecked when the hero is flat', () => {
    expect(viewMenu(3, false).find((item) => item.value === 'tilt')?.checked).toBe(false);
  });
});
