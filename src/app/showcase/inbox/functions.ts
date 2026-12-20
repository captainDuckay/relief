import { SearchSuggestion } from '../../../lib/relief';
import { Mail } from './models';

const FILTERS: Readonly<Record<string, (mail: Mail) => boolean>> = {
  unread: (mail) => mail.unread,
  flagged: (mail) => mail.flagged,
};

export function visibleMail(mail: readonly Mail[], filter: string, query: string): Mail[] {
  const keep = FILTERS[filter] ?? (() => true);
  const needle = query.trim().toLowerCase();
  return mail.filter(
    (m) =>
      keep(m) &&
      (!needle ||
        m.subject.toLowerCase().includes(needle) ||
        m.from.toLowerCase().includes(needle)),
  );
}

export function mailSuggestions(mail: readonly Mail[]): SearchSuggestion[] {
  return mail.map((m) => ({ label: m.subject, icon: m.icon, detail: m.from }));
}
