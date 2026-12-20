import { Bitmap } from '../core/raster';
import { flipVertical } from './functions';

describe('split button', () => {
  it('turns a bitmap upside down', () => {
    const flipped = flipVertical(Bitmap.fromRows(['#.', '..', '.#']));
    expect(flipped.get(1, 0)).toBeTruthy();
    expect(flipped.get(0, 2)).toBeTruthy();
    expect(flipped.get(0, 0)).toBeFalsy();
  });
});
