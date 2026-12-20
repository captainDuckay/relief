import { formatTime, handFor, parseTime, shortestTurn, timeAtPoint } from './functions';

describe('time picker clock', () => {
  it('reads and writes HH:MM, wrapping round the clock', () => {
    expect(parseTime('17:25')).toEqual({ hour: 17, minute: 25 });
    expect(parseTime('nonsense')).toEqual({ hour: 9, minute: 0 });
    expect(formatTime({ hour: 24, minute: -1 })).toBe('00:59');
  });

  it('picks the hour under a point on either ring', () => {
    const time = { hour: 9, minute: 41 };
    for (const hour of [3, 7, 12, 15, 22, 0]) {
      const { angle, radius } = handFor('hours', { hour, minute: 0 });
      const x = 60 + Math.sin(angle) * radius;
      const y = 94 - Math.cos(angle) * radius;
      expect(timeAtPoint('hours', x, y, time).hour).toBe(hour);
    }
  });

  it('turns the short way round', () => {
    expect(shortestTurn(0.1, Math.PI * 2 - 0.1)).toBeCloseTo(-0.2);
  });
});
