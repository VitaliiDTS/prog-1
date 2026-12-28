import { GeoPoint } from '../common/geo-point.js';
import { Money } from '../common/money.js';
import type { Payment, PaymentSubject } from '../payment/payment.repository.js';
import type {
  PaymentOrder,
  PaymentService,
  Settlement,
} from '../payment/payment.service.js';
import { DeliveryAddress } from './domain/delivery-address.js';
import { Order } from './domain/order.js';
import { OrderLine } from './domain/order-line.js';
import { PriceBreakdown } from './domain/price-breakdown.js';
import { PaymentStrategies } from './payment-strategies.js';

class FakePayments {
  payment: Partial<Payment> | null = null;
  overdue = false;
  readonly opened: PaymentOrder[] = [];
  readonly givenBack: PaymentSubject[] = [];

  async open(order: PaymentOrder): Promise<string> {
    this.opened.push(order);
    return 'https://bank.test/1';
  }

  async settle(): Promise<Settlement> {
    return { payment: this.payment as Payment | null, changed: false };
  }

  async giveBack(subject: PaymentSubject): Promise<void> {
    this.givenBack.push(subject);
  }

  isOverdue(): boolean {
    return this.overdue;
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

  let payments: FakePayments;
  let strategies: PaymentStrategies;

  beforeEach(() => {
    payments = new FakePayments();
    strategies = new PaymentStrategies(payments as unknown as PaymentService);
  });

  it('sends a card order to the bank with its price', async () => {
    const url = await strategies
      .forMethod('CARD_ONLINE')
      .open(order('CARD_ONLINE'), 'Puzata Khata');

    expect(url).toBe('https://bank.test/1');
    expect(payments.opened).toEqual([
      {
        customerId: 'customer-1',
        orderId: 'order-1',
        purpose: 'Order order-1 at Puzata Khata',
        amount: Money.parse('301.50'),
      },
    ]);
  });

  it('keeps a card order waiting until the bank answers', async () => {
    const card = order('CARD_ONLINE');
    payments.payment = { status: 'PENDING' };

    await strategies.forMethod('CARD_ONLINE').settle(card, at);

    expect(card.status).toBe('PENDING_PAYMENT');
  });

  it('places a card order the bank charged', async () => {
    const card = order('CARD_ONLINE');
    payments.payment = { status: 'CHARGED', providerRef: 'inv-1' };

    await strategies.forMethod('CARD_ONLINE').settle(card, at);

    expect(card.status).toBe('PLACED');
    expect(card.paymentRef).toBe('inv-1');
  });

  it('cancels a card order the bank closed', async () => {
    const card = order('CARD_ONLINE');
    payments.payment = {
      status: 'FAILED',
      failReason: 'Not enough money on the card',
    };

    await strategies.forMethod('CARD_ONLINE').settle(card, at);

    expect(card.status).toBe('CANCELLED');
    expect(card.closeReason).toBe('Not enough money on the card');
  });

  it('cancels a card order nobody came to pay for', async () => {
    const card = order('CARD_ONLINE');

    await strategies.forMethod('CARD_ONLINE').settle(card, at);
    expect(card.status).toBe('PENDING_PAYMENT');

    payments.overdue = true;
    await strategies.forMethod('CARD_ONLINE').settle(card, at);
    expect(card.closeReason).toBe('The payment was not made in time');
  });

  it('gives the money of a card order back', async () => {
    await strategies.forMethod('CARD_ONLINE').refund(order('CARD_ONLINE'));

    expect(payments.givenBack).toEqual([
      { customerId: 'customer-1', orderId: 'order-1' },
    ]);
  });

  it('places a cash order without touching the bank', async () => {
    const cash = order('CASH');
    const strategy = strategies.forMethod('CASH');

    await strategy.settle(cash, at);
    await strategy.refund(cash);

    expect(cash.status).toBe('PLACED');
    expect(await strategy.open(cash, 'Puzata Khata')).toBeNull();
    expect(payments.opened).toEqual([]);
    expect(payments.givenBack).toEqual([]);
  });
});
