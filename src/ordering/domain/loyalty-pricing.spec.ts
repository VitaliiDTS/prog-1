import { Money } from '../../common/money.js';
import { deliveryOption } from './delivery-option.js';
import {
  FreeStandardDelivery,
  PointsPayment,
  RegularCustomerDiscount,
} from './loyalty-pricing.js';
import { BasePriceCalculator } from './price-calculator.js';
import type { PricingContext } from './price-calculator.js';

const base = new BasePriceCalculator();

const context = (
  type: 'STANDARD' | 'EXPRESS' | 'PICKUP' = 'STANDARD',
): PricingContext => ({
  foodSubtotal: Money.parse('400'),
  roadKm: 3,
  option: deliveryOption(type),
});

describe('loyalty pricing decorators', () => {
  it('takes five percent off the food for a regular customer', () => {
    const plain = base.calculate(context());
    const price = new RegularCustomerDiscount(base, 5).calculate(context());

    expect(price.adjustments).toHaveLength(1);
    expect(price.adjustments[0].amount).toEqual(Money.parse('20'));
    expect(price.total()).toEqual(plain.total().minus(Money.parse('20')));
  });

  it('covers standard delivery for a Leleka Plus member', () => {
    const plain = base.calculate(context());
    const price = new FreeStandardDelivery(base).calculate(context());

    expect(price.deliveryFee).toEqual(plain.deliveryFee);
    expect(price.total()).toEqual(plain.total().minus(plain.deliveryFee));
  });

  it('leaves the express surcharge to the customer', () => {
    const plain = base.calculate(context('EXPRESS'));
    const price = new FreeStandardDelivery(base).calculate(context('EXPRESS'));

    expect(price.total()).toEqual(
      plain.total().minus(plain.deliveryFee).plus(Money.parse('30')),
    );
  });

  it('adds nothing when there is no delivery to cover', () => {
    const price = new FreeStandardDelivery(base).calculate(context('PICKUP'));

    expect(price.adjustments).toEqual([]);
  });

  it('spends points as money and never more than the order', () => {
    const price = new PointsPayment(base, 50, Money.parse('1')).calculate(
      context(),
    );

    expect(price.adjustments[0].label).toBe('50 points');
    expect(price.adjustments[0].amount).toEqual(Money.parse('50'));
  });

  it('stacks in the order the facade builds them', () => {
    const chain = new PointsPayment(
      new FreeStandardDelivery(new RegularCustomerDiscount(base, 5)),
      30,
      Money.parse('1'),
    );

    const price = chain.calculate(context());
    const plain = base.calculate(context());

    expect(price.adjustments.map((row) => row.label)).toEqual([
      'Regular customer −5%',
      'Leleka Plus delivery',
      '30 points',
    ]);
    expect(price.total()).toEqual(
      plain
        .total()
        .minus(Money.parse('20'))
        .minus(plain.deliveryFee)
        .minus(Money.parse('30')),
    );
  });
});
