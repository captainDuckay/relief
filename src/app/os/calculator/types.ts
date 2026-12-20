export type CalculatorOperator = '+' | '-' | 'x' | '/';

export type CalculatorDigit =
  '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';

export type CalculatorKey = CalculatorDigit | CalculatorOperator | '=' | 'C';
