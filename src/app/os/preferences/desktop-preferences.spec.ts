import { TestBed } from '@angular/core/testing';
import { DesktopPreferences } from './desktop-preferences';

describe('DesktopPreferences', () => {
  it('starts at full brightness, with the highest contrast', () => {
    TestBed.configureTestingModule({ providers: [DesktopPreferences] });
    const preferences = TestBed.inject(DesktopPreferences);
    expect(preferences.brightness()).toBe(100);
    expect(preferences.contrast()).toBe('high');
  });
});
