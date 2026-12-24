import { Bitmap } from '../../../lib/relief';
import { seededRandom } from '../functions';
import { NOTES, STEPS } from './constants';
import { drawTune, nextBar, noteFrequency, noteUnder, notesAt } from './functions';

const blank = () => new Bitmap(STEPS, NOTES);

describe('music box', () => {
  it('plays higher rows higher, five notes to the octave', () => {
    const pitches = Array.from({ length: NOTES }, (_, row) => noteFrequency(row));
    expect([...pitches].sort((a, b) => b - a)).toEqual(pitches);
    expect(noteFrequency(0)).toBeCloseTo(noteFrequency(5) * 2);
  });

  it('reads the notes of one step', () => {
    const tune = blank().fillRect(3, 1, 1, 1).fillRect(3, 7, 1, 1).fillRect(4, 2, 1, 1);
    expect(notesAt(tune, 3)).toEqual([1, 7]);
  });

  it('writes the next bar by the rules of Life', () => {
    const blinkers = blank().hline(2, 2, 3).hline(9, 2, 3).hline(2, 7, 3).hline(9, 7, 3);
    const next = nextBar(blinkers, seededRandom(1));
    expect(next.data).toEqual(
      blank().vline(3, 1, 3).vline(10, 1, 3).vline(3, 6, 3).vline(10, 6, 3).data,
    );
  });

  it('never falls silent', () => {
    const random = seededRandom(1);
    let tune = blank();
    for (let bar = 0; bar < 200; bar++) {
      tune = nextBar(tune, random);
      expect(tune.litCount()).toBeGreaterThan(0);
    }
  });

  it.each([
    { width: 200, height: 150 },
    { width: 97, height: 105 },
  ])('finds the note under the tiles it is drawn on, on a stage of %o', (stage) => {
    const tune = blank().fillRect(5, 4, 1, 1);
    const drawing = drawTune(tune, 0, 0, stage);
    const found = new Set<string>();
    for (let y = 0; y < stage.height; y++) {
      for (let x = 0; x < stage.width; x++) {
        const note = noteUnder({ x, y }, stage);
        if (drawing.get(x, y) === 1 && note) found.add(`${note.x},${note.y}`);
      }
    }
    expect([...found]).toEqual(['5,4']);
  });
});
