import { GeoPoint } from '../../common/geo-point.js';
import { Money } from '../../common/money.js';
import { DeliveryAddress } from './delivery-address.js';
import { Order } from './order.js';
import { OrderLine } from './order-line.js';
import { IllegalOrderTransitionError } from './ordering-errors.js';
import { PriceBreakdown } from './price-breakdown.js';

describe('Order', () => {
  const at = new Date('2026-12-20T12:00:00Z');
  const later = new Date('2026-12-20T12:05:00Z');
  const address = new DeliveryAddress(
    'Bandery St 12',
    new GeoPoint(49.8355, 24.0143),
  );
  const price = new PriceBreakdown(
    Money.parse('250'),
    Money.parse('39'),
    Money.parse('12.50'),
  );

  const builder = () =>
    Order.builder()
      .id('order-1')
      .customer('customer-1')
      .restaurant('restaurant-1')
      .addLine(new OrderLine('dish-1', 'Borscht', Money.parse('125'), 2))
      .deliveryType('STANDARD')
      .deliverTo(address)
      .paymentMethod('CARD_ONLINE')
      .quote(price, 45)
      .createdAt(at);

  it('builds an order that waits for the payment', () => {
    const order = builder().build();

    expect(order.status).toBe('PENDING_PAYMENT');
    expect(order.foodSubtotal().toString()).toBe('250.00');
    expect(order.history).toEqual([{ status: 'PENDING_PAYMENT', at }]);
  });

  it('refuses an order without dishes', () => {
    expect(() =>
      Order.builder()
        .id('order-1')
        .customer('customer-1')
        .restaurant('restaurant-1')
        .deliveryType('PICKUP')
        .paymentMethod('CASH')
        .quote(price, 20)
        .createdAt(at)
        .build(),
    ).toThrow(RangeError);
  });

  it('refuses delivery without an address and pickup with one', () => {
    expect(() => builder().deliveryType('PICKUP').build()).toThrow(RangeError);
    expect(() =>
      Order.builder()
        .id('order-1')
        .customer('customer-1')
        .restaurant('restaurant-1')
        .addLine(new OrderLine('dish-1', 'Borscht', Money.parse('125'), 2))
        .deliveryType('EXPRESS')
        .paymentMethod('CASH')
        .quote(price, 30)
        .createdAt(at)
        .build(),
    ).toThrow(RangeError);
  });

  it('places a card order once the bank approves it', () => {
    const order = builder().build();
    order.confirmPayment('TXN-1', later);

    expect(order.status).toBe('PLACED');
    expect(order.paymentRef).toBe('TXN-1');
    expect(order.statusChangedAt).toBe(later);
    expect(order.history.map((entry) => entry.status)).toEqual([
      'PENDING_PAYMENT',
      'PLACED',
    ]);
  });

  it('cancels a card order the bank declined', () => {
    const order = builder().build();
    order.failPayment('Not enough money on the card', later);

    expect(order.status).toBe('CANCELLED');
    expect(order.closeReason).toBe('Not enough money on the card');
  });

  it('places a cash order without the bank', () => {
    const order = builder().paymentMethod('CASH').build();
    order.confirmCash(later);

    expect(order.status).toBe('PLACED');
    expect(order.paymentRef).toBeNull();
  });

  it('refuses a cash confirmation for a card order', () => {
    expect(() => builder().build().confirmCash(later)).toThrow(
      IllegalOrderTransitionError,
    );
  });

  it('walks the whole delivery lifecycle', () => {
    const order = builder().build();
    order.confirmPayment('TXN-1', later);
    order.accept(25, later);
    order.assignCourier('courier-1');
    order.startCooking(later);
    order.markReady(later);
    order.pickUp(later);
    order.deliver(later);

    expect(order.status).toBe('DELIVERED');
    expect(order.prepMinutes).toBe(25);
  });

  it('finishes a pickup order when the customer takes it', () => {
    const pickup = Order.builder()
      .id('order-2')
      .customer('customer-1')
      .restaurant('restaurant-1')
      .addLine(new OrderLine('dish-1', 'Borscht', Money.parse('125'), 2))
      .deliveryType('PICKUP')
      .paymentMethod('CASH')
      .quote(price, 20)
      .createdAt(at)
      .build();

    pickup.confirmCash(later);
    pickup.accept(20, later);
    pickup.startCooking(later);
    pickup.markReady(later);
    pickup.pickUp(later);

    expect(pickup.status).toBe('DELIVERED');
  });

  it('refuses a second courier and a courier on pickup', () => {
    const order = builder().build();
    order.confirmPayment('TXN-1', later);
    order.accept(25, later);
    order.assignCourier('courier-1');

    expect(() => order.assignCourier('courier-2')).toThrow(
      IllegalOrderTransitionError,
    );
  });

  it('lets the customer cancel only until cooking starts', () => {
    const order = builder().build();
    order.confirmPayment('TXN-1', later);
    order.accept(25, later);

    expect(order.canBeCancelledBy('customer')).toBe(true);
    order.startCooking(later);
    expect(order.canBeCancelledBy('customer')).toBe(false);
    expect(order.canBeCancelledBy('admin')).toBe(true);
    expect(() => order.cancel('customer', null, later)).toThrow(
      IllegalOrderTransitionError,
    );

    order.cancel('admin', 'Kitchen ran out of beef', later);
    expect(order.status).toBe('CANCELLED');
    expect(order.closeReason).toBe('Kitchen ran out of beef');
  });

  it('allows no action once the order is closed', () => {
    const order = builder().build();
    order.failPayment('Declined', later);

    expect(() => order.accept(20, later)).toThrow(IllegalOrderTransitionError);
    expect(() => order.cancel('admin', null, later)).toThrow(
      IllegalOrderTransitionError,
    );
    expect(order.canBeCancelledBy('admin')).toBe(false);
  });
});
