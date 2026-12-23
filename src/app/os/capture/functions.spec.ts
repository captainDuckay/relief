import { DEFAULT_CAPTURE } from '../../../lib/relief';
import { captureAsk, inPixels, inTiles, recordingTime } from './functions';

describe('recordingTime', () => {
  it('has minutes and seconds, and hours when there are any', () => {
    expect(recordingTime(7_900)).toBe('0:07');
    expect(recordingTime(750_000)).toBe('12:30');
    expect(recordingTime(3_729_000)).toBe('1:02:09');
    expect(recordingTime(-5)).toBe('0:00');
  });
});

describe('tiles and pixels', () => {
  it('go back and forth', () => {
    const area = { x: 10, y: 4, width: 60, height: 40 };
    expect(inPixels(area, 2.5)).toEqual({ x: 25, y: 10, width: 150, height: 100 });
    expect(inTiles(inPixels(area, 2.5), 2.5)).toEqual(area);
  });
});

describe('captureAsk', () => {
  const area = { x: 1, y: 2, width: 3, height: 4 };

  it('has no area for the whole screen', () => {
    expect(captureAsk(DEFAULT_CAPTURE, area)).toMatchObject({ area: null, window: null });
  });

  it('names the window of a program, and only the area of one of the desktop', () => {
    const options = { ...DEFAULT_CAPTURE, subject: 'window' } as const;
    expect(captureAsk({ ...options, window: 'program-12' }, area)).toMatchObject({
      area,
      window: 12,
    });
    expect(captureAsk({ ...options, window: 'finder' }, area)).toMatchObject({
      area,
      window: null,
    });
  });
});
