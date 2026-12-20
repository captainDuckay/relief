import { INITIAL_EVENTS } from './constants';
import { holidayText, sectionOf, sectionTitle, startingDensity, withEvent } from './functions';

describe('settings', () => {
  it('starts dense on a narrow screen', () => {
    expect(startingDensity(390)).toBe('2');
    expect(startingDensity(1440)).toBe('3');
  });

  it('titles the page after its section', () => {
    expect(sectionTitle('calendar')).toBe('Calendar');
  });

  it('finds the section a setting lives in', () => {
    expect(sectionOf({ label: 'Volume', detail: 'Sound' })).toBe('sound');
    expect(sectionOf({ label: 'Nowhere' })).toBeUndefined();
  });

  it('files a new event in time order, named even when left blank', () => {
    const events = withEvent(INITIAL_EVENTS, { title: '  ', time: '13:00' });
    expect(events.map((e) => e.time)).toEqual(['12:00', '13:00', '16:30', '22:00']);
    expect(events[1].headline).toBe('New event');
  });

  it('reads a holiday as a short range, with a gap for an open end', () => {
    expect(holidayText('2026-12-24', '2026-12-28')).toBe('Dec 24 to Dec 28');
    expect(holidayText('2026-12-24', '')).toBe('Dec 24 to …');
  });
});
