import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LockScreenUser } from '../../../lib/relief';
import { DemoSessionLock } from '../machine/demo/demo-session-lock';
import { Accounts, Programs, SessionLock } from '../machine/machine';
import { WindowAsk } from '../machine/models';
import { DesktopSession } from './desktop-session';

const ada: LockScreenUser = { id: 'ada', name: 'Ada Lovelace' };
const window = { id: 7, program: 'web', title: 'Web', fullscreen: false, attention: false };

describe('DesktopSession', () => {
  const asked = signal<WindowAsk | null>(null);
  const setUp = () => {
    TestBed.configureTestingModule({
      providers: [
        DesktopSession,
        { provide: SessionLock, useClass: DemoSessionLock },
        { provide: Accounts, useValue: { users: signal([ada]), signsInAtStart: signal('') } },
        {
          provide: Programs,
          useValue: {
            installed: signal([{ id: 'web', name: 'Web', icon: 'app' }]),
            windows: signal([window]),
            asked,
          },
        },
      ],
    });
    return { session: TestBed.inject(DesktopSession), lock: TestBed.inject(SessionLock) };
  };

  it('is locked until someone signs in, whatever the computer says', () => {
    const { session, lock } = setUp();
    lock.locked.set(false);
    expect(session.locked()).toBe(true);
    session.signIn(ada);
    expect(session.locked()).toBe(false);
  });

  it('locks when the computer wants it to, and asks for whoever was there', () => {
    const { session, lock } = setUp();
    session.signIn(ada);
    lock.locked.set(true);
    expect(session.locked()).toBe(true);
    expect(session.chosenUser()).toBe('ada');
    expect(session.user()).toBe(ada);
  });

  it('brings a window to the front when its program may, also from the dock', () => {
    const { session } = setUp();
    session.minimize('program-7');
    expect(session.front()).not.toBe('program-7');
    asked.set({ window: 7, wish: 'front' });
    TestBed.tick();
    expect(session.front()).toBe('program-7');
  });
});
