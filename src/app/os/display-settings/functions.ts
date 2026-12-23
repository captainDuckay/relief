import { DisplayPlace, RadioOption } from '../../../lib/relief';

export const displayLine = ({ label, width, height }: DisplayPlace): string =>
  `${label}, ${width} × ${height}`;

export const withMenuBarOn = (places: readonly DisplayPlace[], display: string): DisplayPlace[] =>
  places.map((place) => ({ ...place, primary: place.id === display }));

export const resolutionOptions = (resolutions: readonly string[]): RadioOption[] =>
  resolutions.map((value) => ({ value, label: value.replace('x', ' × ') }));

export const scaleOptions = (scales: readonly number[]): RadioOption[] =>
  scales.map((scale) => ({ value: String(scale), label: `${Math.round(scale * 100)}%` }));

export const refreshRateOptions = (rates: readonly number[]): RadioOption[] =>
  rates.map((rate) => ({ value: String(rate), label: `${rate} Hz` }));

export const keepLine = (seconds: number): string =>
  `It goes back to how it was in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`;
