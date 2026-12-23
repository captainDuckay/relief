import { candidateMove, candidatesLayout, drawCandidates, placeCandidates } from './functions';
import { CandidatePage } from './models';

const page: CandidatePage = {
  candidates: ['Paris', 'Parma', 'Park'],
  chosen: 0,
  hasPrevious: false,
  hasNext: false,
};

describe('candidateMove', () => {
  it('picks by number, and leaves the numbers nothing has to the text', () => {
    expect(candidateMove('2', page)).toEqual({ do: 'pick', index: 1 });
    expect(candidateMove('4', page)).toBeNull();
    expect(candidateMove('0', page)).toBeNull();
  });

  it('moves up and down, round the ends', () => {
    expect(candidateMove('ArrowDown', { ...page, chosen: 2 })).toEqual({ do: 'choose', index: 0 });
    expect(candidateMove('ArrowUp', page)).toEqual({ do: 'choose', index: 2 });
  });

  it('turns the page, picks the chosen one and leaves', () => {
    expect(candidateMove('PageDown', page)).toEqual({ do: 'turn', step: 1 });
    expect(candidateMove('ArrowLeft', page)).toEqual({ do: 'turn', step: -1 });
    expect(candidateMove('Enter', { ...page, chosen: 1 })).toEqual({ do: 'pick', index: 1 });
    expect(candidateMove('Escape', page)).toEqual({ do: 'leave' });
  });

  it('leaves letters to the text, and every key when there is nothing to choose', () => {
    expect(candidateMove('a', page)).toBeNull();
    expect(candidateMove('Enter', { candidates: [], chosen: 0 })).toBeNull();
  });
});

describe('drawCandidates', () => {
  it('inverts the chosen row', () => {
    const drawn = drawCandidates(page, candidatesLayout(page));
    expect(drawn.get(2, 5)).toBe(1);
    expect(drawn.get(2, 23)).toBe(0);
  });

  it('has a row of arrows only when there are more pages', () => {
    const { height } = candidatesLayout(page);
    expect(candidatesLayout({ ...page, hasNext: true }).height).toBeGreaterThan(height);
  });
});

describe('placeCandidates', () => {
  const layout = { width: 99, height: 49, hasPages: false };
  const viewport = { width: 800, height: 600 };

  it('goes under the text', () => {
    const at = { left: 40, top: 100, width: 60, height: 20 };
    expect(placeCandidates(at, layout, 2, viewport)).toEqual({ left: 40, top: 124 });
  });

  it('goes over it near the bottom, and stays inside the right edge', () => {
    const at = { left: 780, top: 560, width: 10, height: 20 };
    expect(placeCandidates(at, layout, 2, viewport)).toEqual({ left: 596, top: 456 });
  });
});
