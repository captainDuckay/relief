import { measureText } from '../core/font';
import { wrapLines } from './functions';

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
