import { DEFAULT_CAPTURE } from './constants';
import { canCapture, confirmLabel, delayMenu, windowMenu } from './functions';

const windows = [
  { id: 'web', label: 'Web' },
  { id: 'notes', label: 'Note Pad' },
];

describe('the capture bar', () => {
  it('says what the button does', () => {
    expect(confirmLabel(DEFAULT_CAPTURE)).toBe('Take Picture');
    expect(confirmLabel({ ...DEFAULT_CAPTURE, kind: 'recording' })).toBe('Start Recording');
  });

  it('ticks the delay that is chosen', () => {
    expect(delayMenu(3).map(({ label, checked }) => [label, checked])).toEqual([
      ['At once', false],
      ['In 3 seconds', true],
      ['In 10 seconds', false],
    ]);
  });

  it('needs a window that is open to capture a window', () => {
    const options = { ...DEFAULT_CAPTURE, subject: 'window' } as const;
    expect(canCapture(options, windows)).toBe(false);
    expect(canCapture({ ...options, window: 'gone' }, windows)).toBe(false);
    expect(canCapture({ ...options, window: 'web' }, windows)).toBe(true);
    expect(canCapture(DEFAULT_CAPTURE, [])).toBe(true);
  });

  it('lists the windows, or says that there are none', () => {
    expect(windowMenu(windows, 'web')[0]).toEqual({ value: 'web', label: 'Web', checked: true });
    expect(windowMenu([], '')).toEqual([{ label: 'No windows are open', disabled: true }]);
  });
});
