import { AppPage } from './types';

const PAGES: Readonly<Record<string, AppPage>> = {
  settings: 'settings',
  os: 'os',
  play: 'play',
};

export function pageFromQuery(query: string): AppPage {
  return PAGES[new URLSearchParams(query).get('page') ?? ''] ?? 'showcase';
}
