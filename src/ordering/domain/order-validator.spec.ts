import { GeoPoint } from '../../common/geo-point.js';
import { Money } from '../../common/money.js';
import { DeliveryAddress } from './delivery-address.js';
import { OrderValidationError } from './ordering-errors.js';
import { OrderValidator } from './order-validator.js';
import { PriceBreakdown } from './price-breakdown.js';

describe('OrderValidator', () => {
  const validator = new OrderValidator();
  const restaurant = {
    name: 'Puzata Khata',
    location: new GeoPoint(49.8419, 24.0315),
    minOrder: Money.parse('150'),
    deliveryRadiusKm: 5,
    isOpen: true,
  };
  const nearby = new DeliveryAddress(
    'Bandery St 12',
    new GeoPoint(49.8355, 24.0143),
  );
  const faraway = new DeliveryAddress(
    'Vynnyky',
    new GeoPoint(49.8311, 24.1322),
  );
  const available = [{ name: 'Borscht', available: true }];

  const check = (
    override: Partial<typeof restaurant>,
    items = available,
    subtotal = '200',
    address: DeliveryAddress | null = nearby,
  ) =>
    validator.beforePricing(
      { ...restaurant, ...override },
      items,
      Money.parse(subtotal),
      'STANDARD',
      address,
    );

  it('accepts an order that meets every rule', () => {
    expect(() => check({})).not.toThrow();
  });

  it.each([
    [
      'a closed restaurant',
      () => check({ isOpen: false }),
      'RESTAURANT_CLOSED',
    ],
    [
      'an unavailable dish',
      () => check({}, [{ name: 'Borscht', available: false }]),
      'ITEM_UNAVAILABLE',
    ],
    [
      'an address outside the zone',
      () => check({}, available, '200', faraway),
      'OUT_OF_DELIVERY_ZONE',
    ],
    [
      'a cart below the minimum',
      () => check({}, available, '120'),
      'BELOW_MINIMUM_ORDER',
    ],
  ])('refuses %s', (_case, run, problem) => {
    expect(run).toThrow(OrderValidationError);
    try {
      run();
    } catch (error) {
      expect((error as OrderValidationError).problem).toBe(problem);
    }
  });

  it('keeps cash orders under the cash limit', () => {
    const small = new PriceBreakdown(
      Money.parse('500'),
      Money.parse('39'),
      Money.parse('25'),
    );
    const large = new PriceBreakdown(
      Money.parse('3000'),
      Money.parse('39'),
      Money.parse('150'),
    );

    expect(() => validator.afterPricing('CASH', small)).not.toThrow();
    expect(() => validator.afterPricing('CARD_ONLINE', large)).not.toThrow();
    expect(() => validator.afterPricing('CASH', large)).toThrow(
      OrderValidationError,
    );
  });
});
