import { Money } from '../../common/money.js';

export class Adjustment {
  constructor(
    readonly label: string,
    readonly amount: Money,
  ) {}
}

export class PriceBreakdown {
  readonly adjustments: readonly Adjustment[];

  constructor(
    readonly foodSubtotal: Money,
    readonly deliveryFee: Money,
    readonly serviceFee: Money,
    adjustments: readonly Adjustment[] = [],
  ) {
    this.adjustments = [...adjustments];
  }

  gross(): Money {
    return this.foodSubtotal.plus(this.deliveryFee).plus(this.serviceFee);
  }

  discount(): Money {
    return this.adjustments.reduce(
      (sum, adjustment) => sum.plus(adjustment.amount),
      Money.ZERO,
    );
  }

  total(): Money {
    return this.gross().minus(this.discount());
  }

  withAdjustment(label: string, amount: Money): PriceBreakdown {
    return new PriceBreakdown(
      this.foodSubtotal,
      this.deliveryFee,
      this.serviceFee,
      [...this.adjustments, new Adjustment(label, amount)],
    );
  }
}
