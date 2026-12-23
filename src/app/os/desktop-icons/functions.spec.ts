import { diskMenu } from './functions';

const card = { id: 'card', name: 'Camera card', removable: true, space: '32 GB' };

describe('diskMenu', () => {
  it('offers to eject only what can be taken out', () => {
    expect(diskMenu(card).map(({ value }) => value)).toEqual(['open', undefined, 'eject']);
    expect(diskMenu({ ...card, removable: false }).map(({ value }) => value)).toEqual(['open']);
  });
});
