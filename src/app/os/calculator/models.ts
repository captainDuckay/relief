import { CalculatorOperator } from './types';

export interface CalculatorState {
  readonly display: string;
  readonly accumulator: number | null;
  readonly operator: CalculatorOperator | null;
  readonly fresh: boolean;
}
