import { GeoPoint } from '../common/geo-point.js';
import { Money } from '../common/money.js';
import { PaymentGateway, PaymentResult } from '../payment/payment.gateway.js';
import { DeliveryAddress } from './domain/delivery-address.js';
import { Order } from './domain/order.js';
import { OrderLine } from './domain/order-line.js';
import { PriceBreakdown } from './domain/price-breakdown.js';
import { PaymentStrategies } from './payment-strategies.js';

class FakeGateway extends PaymentGateway {
  readonly provider = 'fake-bank';
  readonly refunded: string[] = [];

  charge(
    orderId: string,
    amount: Money,
    approve: boolean,
  ): Promise<PaymentResult> {
    return Promise.resolve(
      approve
        ? PaymentResult.approved(`TXN-${orderId}`)
        : PaymentResult.declined('Not enough money on the card'),
    );
  }

  refund(paymentRef: string): Promise<void> {
    this.refunded.push(paymentRef);
    return Promise.resolve();
  }
}

describe('PaymentStrategies', () => {
  const at = new Date('2026-12-20T12:00:00Z');

  const order = (method: 'CARD_ONLINE' | 'CASH') =>
    Order.builder()
      .id('order-1')
      .customer('customer-1')
      .restaurant('restaurant-1')
      .addLine(new OrderLine('dish-1', 'Borscht', Money.parse('125'), 2))
      .deliveryType('STANDARD')
      .deliverTo(
        new DeliveryAddress('Bandery St 12', new GeoPoint(49.8355, 24.0143)),
      )
      .paymentMethod(method)
      .quote(
        new PriceBreakdown(
          Money.parse('250'),
          Money.parse('39'),
          Money.parse('12.50'),
        ),
        45,
      )
      .createdAt(at)
      .build();

  it('places a card order the bank approved', async () => {
    const gateway = new FakeGateway();
    const card = order('CARD_ONLINE');

    const outcome = await new PaymentStrategies(gateway)
      .forMethod('CARD_ONLINE')
      .pay(card, true, at);

    expect(outcome.success).toBe(true);
    expect(card.status).toBe('PLACED');
    expect(card.paymentRef).toBe('TXN-order-1');
  });

  it('cancels a card order the bank declined', async () => {
    const card = order('CARD_ONLINE');

    const outcome = await new PaymentStrategies(new FakeGateway())
      .forMethod('CARD_ONLINE')
      .pay(card, false, at);

    expect(outcome.success).toBe(false);
    expect(outcome.message).toBe('Not enough money on the card');
    expect(card.status).toBe('CANCELLED');
  });

  it('places a cash order without touching the bank', async () => {
    const gateway = new FakeGateway();
    const cash = order('CASH');
    const strategies = new PaymentStrategies(gateway);

    await strategies.forMethod('CASH').pay(cash, true, at);
    await strategies.forMethod('CASH').refund(cash);

    expect(cash.status).toBe('PLACED');
    expect(gateway.refunded).toEqual([]);
  });

  it('returns the money of a paid card order', async () => {
    const gateway = new FakeGateway();
    const card = order('CARD_ONLINE');
    const strategies = new PaymentStrategies(gateway);

    await strategies.forMethod('CARD_ONLINE').pay(card, true, at);
    await strategies.forMethod('CARD_ONLINE').refund(card);

    expect(gateway.refunded).toEqual(['TXN-order-1']);
  });
});
