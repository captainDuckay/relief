import { isLarger, scrollBarPartAt, scrollThumb } from './functions';

describe('scroll bar', () => {
  it('has no thumb when everything fits', () => {
    expect(scrollThumb(100, { top: 0, total: 200, visible: 200 })).toBeNull();
  });

  it('sizes and places the thumb along the track', () => {
    expect(scrollThumb(100, { top: 0, total: 400, visible: 200 })).toEqual({
      at: 14,
      length: 36,
      track: 72,
    });
    expect(scrollThumb(100, { top: 200, total: 400, visible: 200 })).toEqual({
      at: 50,
      length: 36,
      track: 72,
    });
  });

  it('forgives content a rounded pixel', () => {
    expect(isLarger(201, 200)).toBe(false);
    expect(isLarger(202, 200)).toBe(true);
  });

  it('names the part under a press', () => {
    const thumb = { at: 30, length: 20, track: 72 };
    expect(scrollBarPartAt(5, 100, thumb)).toBe('up');
    expect(scrollBarPartAt(95, 100, thumb)).toBe('down');
    expect(scrollBarPartAt(20, 100, thumb)).toBe('track-before');
    expect(scrollBarPartAt(40, 100, thumb)).toBe('thumb');
    expect(scrollBarPartAt(60, 100, thumb)).toBe('track-after');
    expect(scrollBarPartAt(40, 100, null)).toBeNull();
  });
});
