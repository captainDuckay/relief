import { vpnLabel } from './functions';

describe('network settings', () => {
  it('says when a VPN is on its way', () => {
    expect(vpnLabel({ id: 'work', name: 'Work', state: 'connecting' })).toBe('Work, connecting…');
    expect(vpnLabel({ id: 'work', name: 'Work', state: 'connected' })).toBe('Work');
  });
});
