import { measureText } from '../core/font';
import { leavingAfter, wrapLines } from './functions';

describe('wrapLines', () => {
  it('leaves text that fills its lines exactly as it is', () => {
    const width = measureText('in May is in');
    expect(wrapLines('Minutes in May is in', width)).toEqual(['Minutes in', 'May is in']);
    expect(wrapLines('Minutes of in May is in ', width)).toEqual(['Minutes of', 'in May is in']);
  });

  it('ends the last line in an ellipsis when there is more', () => {
    const width = measureText('Minutes of the');
    const lines = wrapLines('Minutes of the meeting in May is in Documents', width);
    expect(lines).toEqual(['Minutes of the', 'meeting in M…']);
  });

  it('ends a word wider than the line in an ellipsis', () => {
    expect(wrapLines('Photographs', measureText('Photo…'))).toEqual(['Photo…']);
  });
});

describe('leavingAfter', () => {
  it('lets each have its own time, and keeps what is urgent or has none', () => {
    const notes = [
      { id: 'plain', title: 'Saved' },
      { id: 'own', title: 'Song', seconds: 2 },
      { id: 'stays', title: 'Upload', seconds: 0 },
      { id: 'urgent', title: 'Low battery', urgent: true, seconds: 2 },
    ];
    const after = [...leavingAfter(notes, 6)].map(([{ id }, seconds]) => [id, seconds]);
    expect(after).toEqual([
      ['plain', 6],
      ['own', 2],
    ]);
  });
});
