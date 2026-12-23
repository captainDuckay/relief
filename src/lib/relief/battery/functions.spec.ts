import { batteryLabel, drawBattery, filledColumns } from './functions';

describe('battery', () => {
  it('fills with its level and never looks empty while something is left', () => {
    expect(filledColumns(0)).toBe(0);
    expect(filledColumns(2)).toBe(1);
    expect(filledColumns(50)).toBe(3);
    expect(filledColumns(140)).toBe(6);
  });

  it('draws charging the same at any level', () => {
    expect(drawBattery(10, true).data).toEqual(drawBattery(90, true).data);
    expect(drawBattery(10, false).data).not.toEqual(drawBattery(90, false).data);
  });

  it('says its level', () => {
    expect(batteryLabel(79.6, false)).toBe('Battery 80%');
    expect(batteryLabel(5, true)).toBe('Battery 5%, charging');
  });
});
