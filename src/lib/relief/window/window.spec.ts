import { TestBed } from '@angular/core/testing';
import { ReliefWindowManager } from '../desktop/window-manager';
import { ReliefWindow } from './window';

describe('ReliefWindow', () => {
  it('stops following the desktop once it is destroyed', async () => {
    TestBed.configureTestingModule({ providers: [ReliefWindowManager] });
    const manager = TestBed.inject(ReliefWindowManager);
    const fixture = TestBed.createComponent(ReliefWindow);
    const { componentInstance: relief } = fixture;
    relief.x.set(200);
    manager.size.set([100, 100]);
    await fixture.whenStable();
    expect(relief.x()).toBe(76);

    fixture.destroy();
    manager.size.set([50, 50]);
    TestBed.tick();
    expect(relief.x()).toBe(76);
  });
});
