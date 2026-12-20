import type { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import type { Env } from '../common/env.js';
import { GeoPoint } from '../common/geo-point.js';
import { Money } from '../common/money.js';
import { DomainEvents } from '../events/domain-events.js';
import { DeliveryAddress } from './domain/delivery-address.js';
import type { DeliveryType } from './domain/delivery-type.js';
import { Order } from './domain/order.js';
import { OrderLine } from './domain/order-line.js';
import type { OrderStatus } from './domain/order-status.js';
import { PriceBreakdown } from './domain/price-breakdown.js';
import { OrderEvents, ORDER_STATUS_CHANGED } from './order-events.js';
import type { OrderStatusChanged } from './order-events.js';
import { OrderProgress } from './order-progress.js';
import {
  OrderRepository,
  type OrderView,
  type PaymentRecord,
} from './order.repository.js';

class FakeOrders extends OrderRepository {
  readonly views = new Map<string, OrderView>();
  private ids = 0;

  nextId(): string {
    this.ids += 1;
    return `generated-${this.ids}`;
  }

  create(order: Order, _payment: PaymentRecord | null): Promise<void> {
    this.views.set(order.id, {
      order,
      restaurantName: 'Puzata Khata',
      restaurantPrepMinutes: 25,
      history: [...order.history],
    });
    return Promise.resolve();
  }

  updateStatus(order: Order, _payment: PaymentRecord | null): Promise<void> {
    const view = this.views.get(order.id);
    if (view !== undefined) {
      view.history = [...order.history];
    }
    return Promise.resolve();
  }

  findById(id: string): Promise<Order | null> {
    return Promise.resolve(this.views.get(id)?.order ?? null);
  }

  findView(id: string): Promise<OrderView | null> {
    return Promise.resolve(this.views.get(id) ?? null);
  }

  listForCustomer(customerId: string): Promise<OrderView[]> {
    return Promise.resolve(
      [...this.views.values()].filter(
        (view) => view.order.customerId === customerId,
      ),
    );
  }

  listOpen(): Promise<OrderView[]> {
    return Promise.resolve([...this.views.values()]);
  }

  listRecent(limit: number): Promise<OrderView[]> {
    return Promise.resolve([...this.views.values()].slice(0, limit));
  }

  markRefunded(_orderId: string): Promise<void> {
    return Promise.resolve();
  }
}

class FixedClock extends Clock {
  now(): Date {
    return new Date('2026-12-20T12:00:00Z');
  }
}

describe('OrderProgress', () => {
  const at = new Date('2026-12-20T12:00:00Z');

  const placedOrder = (deliveryType: DeliveryType = 'STANDARD'): Order => {
    const builder = Order.builder()
      .id('order-1')
      .customer('customer-1')
      .restaurant('restaurant-1')
      .addLine(new OrderLine('dish-1', 'Borscht', Money.parse('125'), 2))
      .deliveryType(deliveryType)
      .paymentMethod('CASH')
      .quote(
        new PriceBreakdown(
          Money.parse('250'),
          Money.parse('39'),
          Money.parse('12.50'),
        ),
        45,
      )
      .createdAt(at);
    if (deliveryType !== 'PICKUP') {
      builder.deliverTo(
        new DeliveryAddress('Bandery St 12', new GeoPoint(49.8355, 24.0143)),
      );
    }
    const order = builder.build();
    order.confirmCash(at);
    return order;
  };

  const settings = (enabled: boolean) =>
    ({
      get: (key: keyof Env) => (key === 'ORDER_AUTO_PROGRESS' ? enabled : 1),
    }) as unknown as ConfigService<Env, true>;

  const build = async (order: Order, enabled = true) => {
    const orders = new FakeOrders();
    await orders.create(order, null);
    const events = new DomainEvents();
    const seen: OrderStatus[] = [];
    events.on<OrderStatusChanged>(ORDER_STATUS_CHANGED, (event) => {
      seen.push(event.status);
    });
    const progress = new OrderProgress(
      orders,
      events,
      new OrderEvents(events),
      new FixedClock(),
      settings(enabled),
    );
    await progress.onModuleInit();
    return { progress, seen, orders };
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('walks a delivery order from placed to the courier', async () => {
    const order = placedOrder();
    const { seen, progress } = await build(order);

    await vi.advanceTimersByTimeAsync(60_000);
    progress.onApplicationShutdown();

    expect(order.status).toBe('DELIVERING');
    expect(seen).toEqual(['ACCEPTED', 'PREPARING', 'READY', 'DELIVERING']);
    expect(order.prepMinutes).toBe(25);
    expect(order.courierId).not.toBeNull();
  });

  it('leaves a pickup order waiting at the restaurant', async () => {
    const order = placedOrder('PICKUP');
    const { progress } = await build(order);

    await vi.advanceTimersByTimeAsync(60_000);
    progress.onApplicationShutdown();

    expect(order.status).toBe('READY');
  });

  it('stops following an order that was cancelled', async () => {
    const order = placedOrder();
    const { progress, seen } = await build(order);

    await vi.advanceTimersByTimeAsync(5_000);
    order.cancel('customer', 'Changed my mind', at);
    progress.follow(order.id);
    await vi.advanceTimersByTimeAsync(60_000);
    progress.onApplicationShutdown();

    expect(order.status).toBe('CANCELLED');
    expect(seen).toEqual(['ACCEPTED']);
  });

  it('does nothing when the demo progression is switched off', async () => {
    const order = placedOrder();
    const { progress } = await build(order, false);

    await vi.advanceTimersByTimeAsync(60_000);
    progress.onApplicationShutdown();

    expect(order.status).toBe('PLACED');
  });
});
