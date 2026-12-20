import {
  DISPLAY_LENGTH,
  ERROR_DISPLAY,
  INITIAL_CALCULATOR,
  RESULT_DECIMALS,
} from './constants';
import { CalculatorState } from './models';
import { CalculatorDigit, CalculatorKey, CalculatorOperator } from './types';

const operations: Readonly<
  Record<CalculatorOperator, (a: number, b: number) => number>
> = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  x: (a, b) => a * b,
  '/': (a, b) => (b === 0 ? NaN : a / b),
};

const typedKeys: Readonly<Record<string, CalculatorKey>> = {
  '*': 'x',
  x: 'x',
  '+': '+',
  '-': '-',
  '/': '/',
  '=': '=',
  Enter: '=',
};

const isDigit = (key: string): key is CalculatorDigit => /^\d$/.test(key);

export function formatResult(value: number): string {
  if (!Number.isFinite(value)) return ERROR_DISPLAY;
  const scale = 10 ** RESULT_DECIMALS;
  return String(Math.round(value * scale) / scale).slice(0, DISPLAY_LENGTH);
}

export function pressed(
  state: CalculatorState,
  key: CalculatorKey,
): CalculatorState {
  if (key === 'C') return INITIAL_CALCULATOR;
  if (isDigit(key)) {
    const display =
      state.fresh || state.display === '0'
        ? key
        : (state.display + key).slice(0, DISPLAY_LENGTH);
    return { ...state, display, fresh: false };
  }
  const value = Number(state.display);
  const pending =
    state.operator !== null && state.accumulator !== null && !state.fresh;
  const accumulator = pending
    ? operations[state.operator!](state.accumulator!, value)
    : value;
  return {
    display: pending ? formatResult(accumulator) : state.display,
    accumulator,
    operator: key === '=' ? null : key,
    fresh: true,
  };
}

export function withoutLastDigit(state: CalculatorState): CalculatorState {
  if (state.fresh) return state;
  const display = state.display.slice(0, -1) || '0';
  return { ...state, display };
}

export const calculatorKeyFor = (typed: string): CalculatorKey | null =>
  isDigit(typed) ? typed : (typedKeys[typed] ?? null);
