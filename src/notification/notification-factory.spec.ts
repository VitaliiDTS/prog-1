import type { OrderStatusChanged } from '../ordering/order-events.js';
import { ORDER_STATUS_CHANGED } from '../ordering/order-events.js';
import { NotificationFactories } from './notification-factory.js';

describe('NotificationFactories', () => {
  const factories = new NotificationFactories();

  const event = (
    overrides: Partial<OrderStatusChanged> = {},
  ): OrderStatusChanged => ({
    name: ORDER_STATUS_CHANGED,
    at: new Date('2026-12-20T12:00:00Z'),
    orderId: 'order-1',
    customerId: 'customer-1',
    restaurantId: 'restaurant-1',
    restaurantName: 'Puzata Khata',
    status: 'ACCEPTED',
    previousStatus: 'PLACED',
    deliveryType: 'STANDARD',
    etaMinutes: 45,
    prepMinutes: 25,
    closeReason: null,
    ...overrides,
  });

  it('writes the notification of the status it belongs to', () => {
    const accepted = event();

    const notification = factories.forStatus('ACCEPTED')?.create(accepted);

    expect(notification?.kind).toBe('ACCEPTED');
    expect(notification?.userId).toBe('customer-1');
    expect(notification?.orderId).toBe('order-1');
    expect(notification?.title).toBe('Puzata Khata accepted your order');
    expect(notification?.body).toContain('25 minutes');
    expect(notification?.createdAt).toEqual(accepted.at);
  });

  it('has nothing to say while an order waits for its payment', () => {
    expect(factories.forStatus('PENDING_PAYMENT')).toBeNull();
  });

  it('tells a pickup customer to collect the order', () => {
    const ready = event({ status: 'READY', deliveryType: 'PICKUP' });

    const notification = factories.forStatus('READY')?.create(ready);

    expect(notification?.title).toBe('Ready to collect');
    expect(notification?.body).toContain('Puzata Khata');
  });

  it('tells a delivery customer that a courier takes over', () => {
    const ready = event({ status: 'READY' });

    expect(factories.forStatus('READY')?.create(ready).title).toBe(
      'Your order is ready',
    );
  });

  it('passes on the reason an order was closed', () => {
    const cancelled = event({
      status: 'CANCELLED',
      closeReason: 'The bank declined the payment',
    });

    expect(factories.forStatus('CANCELLED')?.create(cancelled).body).toBe(
      'The bank declined the payment',
    );
  });

  it('falls back to its own words when there is no reason', () => {
    const rejected = event({ status: 'REJECTED' });

    expect(factories.forStatus('REJECTED')?.create(rejected).body).toContain(
      'back to your card',
    );
  });

  it('covers every status a customer should hear about', () => {
    for (const status of [
      'PLACED',
      'ACCEPTED',
      'PREPARING',
      'READY',
      'DELIVERING',
      'DELIVERED',
      'CANCELLED',
      'REJECTED',
    ] as const) {
      expect(factories.forStatus(status)?.status).toBe(status);
    }
  });
});
