import { nameLines } from './functions';

describe('nameLines', () => {
  it('cuts a name that has one line', () => {
    expect(nameLines('System Settings', 1)).toEqual(['System Se…']);
  });

  it('breaks between words when there is room for two', () => {
    expect(nameLines('System Settings', 2)).toEqual(['System', 'Settings']);
  });

  it('cuts what is left after the last line', () => {
    const lines = nameLines('Minutes of the meeting in May', 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toMatch(/…$/);
  });
});
