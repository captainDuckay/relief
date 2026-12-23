/** What is wrong with a password typed for the second time, once it is as long as the first. */
export const repeatProblem = (password: string, again: string): string =>
  again.length >= password.length && again !== password ? 'These are different.' : '';
