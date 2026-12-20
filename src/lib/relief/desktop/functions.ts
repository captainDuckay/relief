/** The stacking order with `id` moved, or added, to the top. */
export const raised = (order: readonly string[], id: string): readonly string[] => [
  ...without(order, id),
  id,
];

/** The stacking order with `id` taken out. */
export const without = (order: readonly string[], id: string): readonly string[] =>
  order.filter((other) => other !== id);
