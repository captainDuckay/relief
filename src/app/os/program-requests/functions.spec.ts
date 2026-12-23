import { PermissionRequest } from '../machine/models';
import { lastOfKind, permissionWords } from './functions';

const camera: PermissionRequest = {
  kind: 'permission',
  id: 1,
  program: { id: 'web', name: 'Web', icon: 'app' },
  use: 'camera',
};

describe('what programs ask', () => {
  it('says who wants what, and gives the program its own say', () => {
    expect(permissionWords(camera)).toMatchObject({
      title: 'Let Web use the camera?',
      icon: 'camera',
      detail: '',
    });
    expect(permissionWords({ ...camera, reason: 'For the meeting.' }).detail).toBe(
      'Web says: For the meeting.',
    );
  });

  it('keeps the last request of a kind while another is asked', () => {
    const print = { kind: 'print', id: 2, document: 'Minutes', pages: 2 } as const;
    expect(lastOfKind('permission', camera, null)).toBe(camera);
    expect(lastOfKind('permission', print, camera)).toBe(camera);
    expect(lastOfKind('print', null, null)).toBeNull();
  });
});
