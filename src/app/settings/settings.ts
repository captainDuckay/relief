import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  ReliefCursor,
  ReliefHueName,
  ReliefIconButton,
  ReliefNavDrawer,
  ReliefNavRail,
  ReliefSearch,
  ReliefSnackbar,
  ReliefSurface,
  ReliefTopAppBar,
  SearchSuggestion,
} from '../../lib/relief';
import { AccountSheet } from './account-sheet/account-sheet';
import { CalendarSection } from './calendar-section/calendar-section';
import {
  DESTINATIONS,
  DRAWER_DESTINATIONS,
  INITIAL_EVENTS,
  NEW_EVENT_SETTING,
  SETTING_SUGGESTIONS,
} from './constants';
import { DisplaySection } from './display-section/display-section';
import { sectionOf, sectionTitle, startingDensity, withEvent } from './functions';
import { GeneralForm } from './general-form/general-form';
import { CalendarEvent, EventDraft } from './models';
import { NewEventSheet } from './new-event-sheet/new-event-sheet';
import { SoundSection } from './sound-section/sound-section';
import { SettingsSection } from './types';

@Component({
  selector: 'app-settings',
  imports: [
    AccountSheet,
    CalendarSection,
    DisplaySection,
    GeneralForm,
    NewEventSheet,
    ReliefCursor,
    ReliefIconButton,
    ReliefNavDrawer,
    ReliefNavRail,
    ReliefSearch,
    ReliefSnackbar,
    ReliefSurface,
    ReliefTopAppBar,
    SoundSection,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {
  protected readonly _destinations = DESTINATIONS;
  protected readonly _drawerDestinations = DRAWER_DESTINATIONS;
  protected readonly _suggestions = SETTING_SUGGESTIONS;

  protected readonly _section = signal<SettingsSection>('display');
  protected readonly _title = computed(() => sectionTitle(this._section()));
  protected readonly _query = signal('');

  protected readonly _density = signal(
    startingDensity(typeof window === 'undefined' ? Infinity : window.innerWidth),
  );
  protected readonly _pitch = computed(() => Number(this._density()));
  protected readonly _hue = signal<ReliefHueName>('teal');
  protected readonly _night = signal(false);
  protected readonly _spectrum = signal(false);
  protected readonly _wallpaper = signal('The plane');

  protected readonly _volume = signal(64);
  protected readonly _alert = signal('drop');
  protected readonly _chime = signal(true);

  protected readonly _holidayStart = signal('2026-12-24');
  protected readonly _holidayEnd = signal('2026-12-28');
  protected readonly _events = signal<readonly CalendarEvent[]>(INITIAL_EVENTS);
  protected readonly _composing = signal(false);

  protected readonly _name = signal('Ada Lovelace');
  protected readonly _email = signal('ada@example.com');
  protected readonly _updates = signal(true);
  protected readonly _saved = signal(false);

  protected readonly _account = signal(false);

  protected _setSection(id: string): void {
    this._section.set(id as SettingsSection);
  }

  protected _onPicked(suggestion: SearchSuggestion): void {
    const section = sectionOf(suggestion);
    if (section) this._section.set(section);
    if (suggestion.label === NEW_EVENT_SETTING) this._composing.set(true);
  }

  protected _addEvent(draft: EventDraft): void {
    this._events.update((events) => withEvent(events, draft));
  }
}
