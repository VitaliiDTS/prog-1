import type { MessageEvent } from '@nestjs/common';
import { firstValueFrom, toArray } from 'rxjs';
import { GeoPoint } from '../common/geo-point.js';
import { Money } from '../common/money.js';
import { DomainEvents } from '../events/domain-events.js';
import { DeliveryAddress } from './domain/delivery-address.js';
import { Order } from './domain/order.js';
import { OrderLine } from './domain/order-line.js';
import { PriceBreakdown } from './domain/price-breakdown.js';
import { OrderEvents } from './order-events.js';
import { OrderStream, type OrderStatusMessage } from './order-stream.js';

describe('OrderStream', () => {
  const at = new Date('2026-12-20T12:00:00Z');

  const newOrder = (id: string) => {
    const builder = Order.builder()
      .id(id)
      .customer('customer-1')
      .restaurant('restaurant-1')
      .addLine(new OrderLine('dish-1', 'Borscht', Money.parse('125'), 2))
      .deliveryType('STANDARD')
      .deliverTo(
        new DeliveryAddress('Bandery St 12', new GeoPoint(49.8355, 24.0143)),
      )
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
    return builder.build();
  };

  const statusOf = (message: MessageEvent) =>
    (message.data as OrderStatusMessage).status;

  const started = () => {
    const events = new DomainEvents();
    const stream = new OrderStream(events);
    stream.onModuleInit();
    return { stream, publisher: new OrderEvents(events) };
  };

  it('opens with the status the order has now', async () => {
    const { stream } = started();
    const order = newOrder('order-1');

    const first = await firstValueFrom(stream.forOrder(order));

    expect(first.type).toBe('status');
    expect(statusOf(first)).toBe('PENDING_PAYMENT');
  });

  it('sends every later change and ends on a closed order', async () => {
    const { stream, publisher } = started();
    const order = newOrder('order-1');
    const messages = firstValueFrom(stream.forOrder(order).pipe(toArray()));

    order.confirmCash(at);
    await publisher.statusChanged(order, 'Puzata Khata', 'PENDING_PAYMENT');
    order.cancel('customer', 'Changed my mind', at);
    await publisher.statusChanged(order, 'Puzata Khata', 'PLACED');

    expect((await messages).map(statusOf)).toEqual([
      'PENDING_PAYMENT',
      'PLACED',
      'CANCELLED',
    ]);
  });

  it('keeps the orders of other customers out of the stream', async () => {
    const { stream, publisher } = started();
    const mine = newOrder('order-1');
    const theirs = newOrder('order-2');
    const messages = firstValueFrom(stream.forOrder(mine).pipe(toArray()));

    theirs.confirmCash(at);
    await publisher.statusChanged(theirs, 'Puzata Khata', 'PENDING_PAYMENT');
    mine.cancel('customer', null, at);
    await publisher.statusChanged(mine, 'Puzata Khata', 'PENDING_PAYMENT');

    expect((await messages).map(statusOf)).toEqual([
      'PENDING_PAYMENT',
      'CANCELLED',
    ]);
  });

  it('says what happened once and closes a finished order', async () => {
    const { stream } = started();
    const order = newOrder('order-1');
    order.failPayment('The bank declined the payment', at);

    const messages = await firstValueFrom(
      stream.forOrder(order).pipe(toArray()),
    );

    expect(messages).toHaveLength(1);
    expect(statusOf(messages[0])).toBe('CANCELLED');
  });
});
