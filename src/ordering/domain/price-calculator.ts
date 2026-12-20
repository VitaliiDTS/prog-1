import type { Money } from '../../common/money.js';
import type { DeliveryOption } from './delivery-option.js';
import { serviceFee } from './ordering-settings.js';
import { PriceBreakdown } from './price-breakdown.js';

export interface PricingContext {
  readonly foodSubtotal: Money;
  readonly roadKm: number;
  readonly option: DeliveryOption;
}

export interface PriceCalculator {
  calculate(context: PricingContext): PriceBreakdown;
}

export class BasePriceCalculator implements PriceCalculator {
  calculate(context: PricingContext): PriceBreakdown {
    return new PriceBreakdown(
      context.foodSubtotal,
      context.option.fee(context.roadKm),
      serviceFee(context.foodSubtotal),
    );
  }
}
