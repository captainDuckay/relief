import preview from '../../../../.storybook/preview';
import { ReliefSnackbar } from './snackbar';

const meta = preview.meta({
  title: 'Snackbar',
  component: ReliefSnackbar,
  parameters: { reliefBare: true },
  args: {
    open: true,
    message: 'Profile saved',
    icon: 'check',
    actionLabel: 'Undo',
    hue: 'amber',
    duration: 0,
  },
});

export const Amber = meta.story();
export const Teal = meta.story({
  args: { hue: 'teal', message: 'Synced to every plane', icon: 'sparkle', actionLabel: '' },
});
export const Red = meta.story({
  args: {
    hue: 'red',
    message: 'Could not reach the server',
    icon: 'warning',
    actionLabel: 'Retry',
  },
});
