import { INITIAL_CALCULATOR } from './constants';
import {
  calculatorKeyFor,
  formatResult,
  pressed,
  withoutLastDigit,
} from './functions';
import { CalculatorKey } from './types';

const run = (keys: readonly CalculatorKey[]) =>
  keys.reduce(pressed, INITIAL_CALCULATOR);

describe('calculator', () => {
  it('multiplies', () => {
    expect(run(['7', 'x', '6', '=']).display).toBe('42');
  });

  it('chains operations left to right', () => {
    expect(run(['2', '+', '3', 'x', '4', '=']).display).toBe('20');
  });

  it('starts a new number after an operator', () => {
    expect(run(['1', '2', '+', '3']).display).toBe('3');
  });

  it('says Error instead of dividing by zero', () => {
    expect(run(['1', '/', '0', '=']).display).toBe('Error');
  });

  it('keeps to ten characters and six decimals', () => {
    expect(formatResult(1 / 3)).toBe('0.333333');
    expect(
      run(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '1']).display,
    ).toHaveLength(10);
  });

  it('clears everything', () => {
    expect(run(['9', '+', '1', 'C'])).toEqual(INITIAL_CALCULATOR);
  });

  it('deletes the last digit typed, but not a result', () => {
    expect(withoutLastDigit(run(['1', '2'])).display).toBe('1');
    expect(withoutLastDigit(run(['5'])).display).toBe('0');
    const result = run(['2', 'x', '3', '=']);
    expect(withoutLastDigit(result)).toBe(result);
  });

  it('understands typed keys', () => {
    expect(calculatorKeyFor('7')).toBe('7');
    expect(calculatorKeyFor('*')).toBe('x');
    expect(calculatorKeyFor('Enter')).toBe('=');
    expect(calculatorKeyFor('a')).toBeNull();
  });
});
