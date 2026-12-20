import { CalculatorState } from './models';
import { CalculatorKey } from './types';

export const KEYPAD: readonly CalculatorKey[] = [
  '7',
  '8',
  '9',
  '/',
  '4',
  '5',
  '6',
  'x',
  '1',
  '2',
  '3',
  '-',
  '0',
  'C',
  '=',
  '+',
];

export const INITIAL_CALCULATOR: CalculatorState = {
  display: '0',
  accumulator: null,
  operator: null,
  fresh: true,
};

export const DISPLAY_LENGTH = 10;

export const RESULT_DECIMALS = 6;

export const ERROR_DISPLAY = 'Error';
