import { isLarger, roomForGrip, scrollBarPartAt, scrollThumb } from './functions';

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

  it('makes room for a resize grip only where the two meet', () => {
    const grip = { left: 400, top: 200, right: 442, bottom: 242 };
    const hidden = { left: 0, top: 0, right: 0, bottom: 0 };
    expect(roomForGrip({ left: 40, top: 60, right: 430, bottom: 230 }, grip)).toBe(11);
    expect(roomForGrip({ left: 40, top: 60, right: 430, bottom: 200 }, grip)).toBe(0);
    expect(roomForGrip({ left: 40, top: 60, right: 230, bottom: 230 }, grip)).toBe(0);
    expect(roomForGrip({ left: -300, top: -60, right: 22, bottom: 110 }, hidden)).toBe(0);
  });
});
