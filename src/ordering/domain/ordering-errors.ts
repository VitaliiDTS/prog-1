export const ORDER_PROBLEMS = [
  'RESTAURANT_CLOSED',
  'ITEM_UNAVAILABLE',
  'OUT_OF_DELIVERY_ZONE',
  'BELOW_MINIMUM_ORDER',
  'CASH_LIMIT_EXCEEDED',
] as const;

export type OrderProblem = (typeof ORDER_PROBLEMS)[number];

export class OrderValidationError extends Error {
  constructor(
    readonly problem: OrderProblem,
    message: string,
  ) {
    super(message);
    this.name = 'OrderValidationError';
  }
}

export class IllegalOrderTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IllegalOrderTransitionError';
  }
}
