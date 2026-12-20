import { MAIL } from './constants';
import { visibleMail } from './functions';

describe('visibleMail', () => {
  it('keeps the letters the filter asks for', () => {
    expect(visibleMail(MAIL, 'unread', '').map((m) => m.id)).toEqual([1, 2, 4]);
    expect(visibleMail(MAIL, 'flagged', '').map((m) => m.id)).toEqual([1, 3]);
    expect(visibleMail(MAIL, 'all', '')).toHaveLength(MAIL.length);
  });

  it('matches the query against sender and subject, ignoring case', () => {
    expect(visibleMail(MAIL, 'all', '  grace ').map((m) => m.id)).toEqual([1]);
    expect(visibleMail(MAIL, 'flagged', 'HUE').map((m) => m.id)).toEqual([3]);
  });
});
