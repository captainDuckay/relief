import { deviceLine } from '../bluetooth-settings/functions';
import { zoneOption } from '../clock-settings/functions';
import { displayLine, withMenuBarOn } from '../display-settings/functions';
import { networkLine } from '../network-settings/functions';
import { batteryLine } from '../power-settings/functions';
import { updateLine } from '../update-settings/functions';

describe('system settings', () => {
  it('says how a network is doing', () => {
    const network = { id: 'a', name: 'Attic', strength: 90, secured: true };
    expect(networkLine({ ...network, state: 'connected' })).toBe('Connected');
    expect(networkLine({ ...network, state: 'connecting' })).toBe('Joining…');
    expect(networkLine({ ...network, state: 'disconnected' })).toMatch(/^[A-Z]/);
  });

  it('mentions the battery of a device that tells', () => {
    const mouse = { id: 'm', name: 'Mouse', icon: 'mouse', state: 'connected' } as const;
    expect(deviceLine({ ...mouse, battery: 70 })).toBe('Connected, battery 70%');
    expect(deviceLine(mouse)).toBe('Connected');
  });

  it('says how long the battery lasts', () => {
    expect(batteryLine({ level: 80, charging: false, minutesLeft: 305 })).toBe(
      '80%, 5 h 5 min left.',
    );
    expect(batteryLine({ level: 80, charging: true, minutesLeft: null })).toBe('80% and charging.');
  });

  it('counts the updates', () => {
    expect(updateLine('idle', 0)).toBe('Everything is up to date.');
    expect(updateLine('idle', 1)).toBe('1 update is waiting.');
    expect(updateLine('installing', 3)).toBe('Installing…');
  });

  it('names a time zone by its city', () => {
    expect(zoneOption('America/New_York')).toEqual({
      value: 'America/New_York',
      label: 'New York',
    });
  });

  it('has the menu bar on one display only', () => {
    const places = ['a', 'b'].map((id) => ({
      id,
      label: id,
      x: 0,
      y: 0,
      width: 1600,
      height: 900,
    }));
    expect(withMenuBarOn(places, 'b').map(({ primary }) => primary)).toEqual([false, true]);
    expect(displayLine(places[0])).toBe('a, 1600 × 900');
  });
});
