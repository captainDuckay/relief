import {
  connectedNetwork,
  displaySize,
  durationText,
  withPermission,
  withStart,
  withState,
} from './functions';
import { ProgramRule, WirelessNetwork } from './models';

const network = (id: string, state: WirelessNetwork['state']): WirelessNetwork => ({
  id,
  name: id,
  strength: 50,
  secured: true,
  state,
});

describe('machine', () => {
  it('joins one network at a time', () => {
    const networks = [network('a', 'connected'), network('b', 'connecting')];
    const joined = withState(networks, 'b', 'connected', true);
    expect(joined.map(({ state }) => state)).toEqual(['disconnected', 'connected']);
    expect(connectedNetwork(joined)?.id).toBe('b');
  });

  it('leaves the others alone while a network is being joined', () => {
    const networks = [network('a', 'connected'), network('b', 'disconnected')];
    expect(connectedNetwork(withState(networks, 'b', 'connecting', true))?.id).toBe('a');
  });

  it('says how long in hours and minutes', () => {
    expect(durationText(125)).toBe('2 h 5 min');
    expect(durationText(120)).toBe('2 h');
    expect(durationText(40)).toBe('40 min');
    expect(durationText(0)).toBe('0 min');
  });
});

describe('program rules', () => {
  const rule = (id: string): ProgramRule => ({
    program: { id, name: id, icon: 'folder' },
    permissions: [
      { use: 'camera', allowed: false },
      { use: 'location', allowed: false },
    ],
    startsAtSignIn: false,
  });

  it('allows one program one thing', () => {
    const [web, photos] = withPermission([rule('web'), rule('photos')], 'web', 'camera', true);
    expect(web.permissions.map(({ allowed }) => allowed)).toEqual([true, false]);
    expect(photos).toEqual(rule('photos'));
  });

  it('starts one program at sign in', () => {
    const rules = withStart([rule('web'), rule('photos')], 'photos', true);
    expect(rules.map(({ startsAtSignIn }) => startsAtSignIn)).toEqual([false, true]);
  });
});

describe('displaySize', () => {
  const mode = { resolution: '1600x1000', scale: 1, refreshRate: 60 };

  it('lies on its side when the display is turned a quarter', () => {
    expect(displaySize({ ...mode, rotation: 0 })).toEqual({ width: 1600, height: 1000 });
    expect(displaySize({ ...mode, rotation: 270 })).toEqual({ width: 1000, height: 1600 });
    expect(displaySize({ ...mode, rotation: 180 })).toEqual({ width: 1600, height: 1000 });
  });
});
