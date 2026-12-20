import type { Money } from '../../common/money.js';

export class OrderLine {
  constructor(
    readonly componentId: string | null,
    readonly name: string,
    readonly unitPrice: Money,
    readonly quantity: number,
    readonly note = '',
  ) {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new RangeError(`Quantity must be a positive integer: ${quantity}`);
    }
  }

  total(): Money {
    return this.unitPrice.times(this.quantity);
  }
}
