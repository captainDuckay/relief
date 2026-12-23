import { ReliefNotification } from '../../../lib/relief';

export const NOTIFICATION_LIMIT = 4;

/** How many notifications can be read again. */
export const HISTORY_LIMIT = 20;

export const WELCOME_NOTIFICATION: ReliefNotification = {
  id: 'welcome',
  title: 'Welcome to Relief',
  body: 'Press ? for the keyboard shortcuts, or right-click the desktop.',
  icon: 'sparkle',
  time: 'now',
};
