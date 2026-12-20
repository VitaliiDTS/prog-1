import { Money } from '../../common/money.js';
import { deliveryOption } from './delivery-option.js';
import { BasePriceCalculator } from './price-calculator.js';

describe('BasePriceCalculator', () => {
  const calculator = new BasePriceCalculator();

  it('adds the delivery fee and a service fee of five per cent', () => {
    const price = calculator.calculate({
      foodSubtotal: Money.parse('400'),
      roadKm: 3.2,
      option: deliveryOption('STANDARD'),
    });

    expect(price.deliveryFee.toString()).toBe('59.00');
    expect(price.serviceFee.toString()).toBe('20.00');
    expect(price.total().toString()).toBe('479.00');
  });

  it('never charges less than the minimum service fee', () => {
    const price = calculator.calculate({
      foodSubtotal: Money.parse('150'),
      roadKm: 0,
      option: deliveryOption('PICKUP'),
    });

    expect(price.serviceFee.toString()).toBe('9.00');
    expect(price.total().toString()).toBe('159.00');
  });

  it('subtracts adjustments from the total', () => {
    const price = calculator
      .calculate({
        foodSubtotal: Money.parse('400'),
        roadKm: 0,
        option: deliveryOption('PICKUP'),
      })
      .withAdjustment('Regular customer', Money.parse('20'));

    expect(price.discount().toString()).toBe('20.00');
    expect(price.total().toString()).toBe('400.00');
  });
});
