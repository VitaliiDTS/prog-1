import { Money } from '../../common/money.js';
import type { PriceCalculator, PricingContext } from './price-calculator.js';
import { PriceBreakdown } from './price-breakdown.js';

export abstract class PriceCalculatorDecorator implements PriceCalculator {
  constructor(protected readonly inner: PriceCalculator) {}

  calculate(context: PricingContext): PriceBreakdown {
    return this.decorate(this.inner.calculate(context), context);
  }

  protected abstract decorate(
    price: PriceBreakdown,
    context: PricingContext,
  ): PriceBreakdown;
}

export class RegularCustomerDiscount extends PriceCalculatorDecorator {
  constructor(
    inner: PriceCalculator,
    private readonly percent: number,
  ) {
    super(inner);
  }

  protected decorate(price: PriceBreakdown): PriceBreakdown {
    const discount = price.foodSubtotal.percent(this.percent);
    return discount.kop === 0
      ? price
      : price.withAdjustment(`Regular customer −${this.percent}%`, discount);
  }
}

export class FreeStandardDelivery extends PriceCalculatorDecorator {
  protected decorate(
    price: PriceBreakdown,
    context: PricingContext,
  ): PriceBreakdown {
    const covered = price.deliveryFee.minus(context.option.surcharge());
    return covered.kop === 0
      ? price
      : price.withAdjustment('Leleka Plus delivery', covered);
  }
}

export class PointsPayment extends PriceCalculatorDecorator {
  constructor(
    inner: PriceCalculator,
    private readonly points: number,
    private readonly pointValue: Money,
  ) {
    super(inner);
  }

  protected decorate(price: PriceBreakdown): PriceBreakdown {
    const left = price.total();
    const wanted = this.pointValue.times(this.points);
    const amount = wanted.kop > left.kop ? left : wanted;
    return amount.kop === 0
      ? price
      : price.withAdjustment(`${this.points} points`, amount);
  }
}
