import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  const initialUrl = location.pathname + location.search;

  afterEach(() => {
    history.replaceState(null, '', initialUrl);
  });

  it('renders the showcase by default', async () => {
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-showcase')).toBeTruthy();
  });

  it('renders the os page when ?page=os', async () => {
    history.replaceState(null, '', `${location.pathname}?page=os`);
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-os')).toBeTruthy();
  });

  it('renders the settings page when ?page=settings', async () => {
    history.replaceState(null, '', `${location.pathname}?page=settings`);
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-settings')).toBeTruthy();
  });
});
