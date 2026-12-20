import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ReliefFab, ReliefListItem, ReliefNavRail, ReliefText } from '../../../lib/relief';
import { MAIL, MAIL_DESTINATIONS, MAIL_FILTERS } from './constants';
import { mailSuggestions, visibleMail } from './functions';
import { MailHead } from './mail-head/mail-head';

@Component({
  selector: 'app-inbox',
  imports: [MailHead, ReliefFab, ReliefListItem, ReliefNavRail, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inbox.html',
  styleUrl: './inbox.css',
})
export class Inbox {
  protected readonly _destinations = MAIL_DESTINATIONS;
  protected readonly _destination = signal('inbox');
  protected readonly _filters = MAIL_FILTERS;
  protected readonly _filter = signal('all');
  protected readonly _searching = signal(false);
  protected readonly _query = signal('');
  protected readonly _suggestions = mailSuggestions(MAIL);
  protected readonly _visibleMail = computed(() =>
    visibleMail(MAIL, this._filter(), this._searching() ? this._query() : ''),
  );
  protected readonly _openMail = signal(1);

  protected _openFirst(): void {
    this._openMail.update((open) => this._visibleMail()[0]?.id ?? open);
  }
}
