import { TestBed } from '@angular/core/testing';
import { DemoAssistance } from '../machine/demo/demo-assistance';
import { DemoProgramLook } from '../machine/demo/demo-program-look';
import { DemoDisplays } from '../machine/demo/demo-settings';
import { Assistance, Displays, ProgramLook } from '../machine/machine';
import { DesktopPreferences } from './desktop-preferences';

describe('DesktopPreferences', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        DesktopPreferences,
        { provide: Displays, useClass: DemoDisplays },
        { provide: ProgramLook, useClass: DemoProgramLook },
        { provide: Assistance, useClass: DemoAssistance },
      ],
    });
  });

  it('starts at full brightness, with the highest contrast', () => {
    const preferences = TestBed.inject(DesktopPreferences);
    expect(preferences.brightness()).toBe(100);
    expect(preferences.contrast()).toBe('high');
  });

  it('tells programs how the desktop looks', () => {
    const preferences = TestBed.inject(DesktopPreferences);
    const look = TestBed.inject(ProgramLook) as DemoProgramLook;
    preferences.setNight(true);
    preferences.hue.set('teal');
    TestBed.inject(Assistance).lessMotion.set(true);
    TestBed.tick();
    expect(look.look()).toEqual({
      dark: true,
      accent: 'oklch(0.51 0.105 200)',
      moreContrast: false,
      lessMotion: true,
    });
  });

  it('keeps the contrast in the dark for who asks for more', () => {
    const preferences = TestBed.inject(DesktopPreferences);
    TestBed.inject(Displays).brightness.set(5);
    expect(preferences.contrast()).not.toBe('high');
    TestBed.inject(Assistance).moreContrast.set(true);
    expect(preferences.contrast()).toBe('high');
  });
});
