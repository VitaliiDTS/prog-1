import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import type { Env } from '../common/env.js';
import { Money } from '../common/money.js';
import { PaymentError } from './payment.errors.js';
import {
  PaymentGateway,
  type PaymentPage,
  type PaymentRequest,
  type PaymentState,
} from './payment.gateway.js';
import { PaymentGateways } from './payment.gateways.js';
import {
  type NewPayment,
  type Payment,
  PaymentRepository,
  type PaymentStatus,
  type PaymentSubject,
} from './payment.repository.js';
import { PaymentService } from './payment.service.js';

class FakeClock extends Clock {
  current = new Date('2026-12-28T12:00:00Z');

  now(): Date {
    return this.current;
  }

  pass(minutes: number): void {
    this.current = new Date(this.current.getTime() + minutes * 60_000);
  }
}

class FakeGateway extends PaymentGateway {
  state: PaymentState = { kind: 'WAITING' };
  readonly requests: PaymentRequest[] = [];
  readonly withdrawn: string[] = [];
  readonly refunded: [string, string][] = [];
  refusesToWithdraw = false;

  constructor(readonly provider = 'fake-bank') {
    super();
  }

  async open(request: PaymentRequest): Promise<PaymentPage> {
    this.requests.push(request);
    const paymentRef = `${this.provider}-${this.requests.length}`;
    return { paymentRef, url: `https://bank.test/${paymentRef}` };
  }

  async check(): Promise<PaymentState> {
    return this.state;
  }

  async withdraw(paymentRef: string): Promise<void> {
    if (this.refusesToWithdraw) {
      throw new PaymentError('The payment is in progress');
    }
    this.withdrawn.push(paymentRef);
  }

  async refund(paymentRef: string, amount: Money): Promise<void> {
    this.refunded.push([paymentRef, amount.toString()]);
  }
}

class FakePayments extends PaymentRepository {
  readonly rows: Payment[] = [];

  async add(payment: NewPayment): Promise<void> {
    this.rows.unshift({
      ...payment,
      id: `payment-${this.rows.length + 1}`,
      status: 'PENDING',
      failReason: null,
    });
  }

  async latestByCard(subject: PaymentSubject): Promise<Payment | null> {
    return (
      this.rows.find(
        (row) =>
          row.customerId === subject.customerId &&
          row.orderId === subject.orderId,
      ) ?? null
    );
  }

  async findByRef(): Promise<Payment | null> {
    return null;
  }

  async listPending(): Promise<Payment[]> {
    return this.rows.filter((row) => row.status === 'PENDING');
  }

  async move(
    payment: Payment,
    next: PaymentStatus,
    failReason?: string,
  ): Promise<boolean> {
    const index = this.rows.findIndex(
      (row) => row.id === payment.id && row.status === payment.status,
    );
    if (index === -1) {
      return false;
    }
    this.rows[index] = {
      ...this.rows[index],
      status: next,
      failReason: failReason ?? null,
    };
    return true;
  }
}

describe('PaymentService', () => {
  const subject = { customerId: 'ann', orderId: 'order-1' };
  const order = {
    ...subject,
    purpose: 'Order 1',
    amount: Money.parse('184.50'),
  };
  let gateway: FakeGateway;
  let payments: FakePayments;
  let clock: FakeClock;
  let service: PaymentService;

  const build = (gateways: PaymentGateways) =>
    new PaymentService(
      gateways,
      payments,
      clock,
      new ConfigService<Env, true>({ WEB_ORIGIN: 'http://shop.test' }),
    );

  beforeEach(() => {
    gateway = new FakeGateway();
    payments = new FakePayments();
    clock = new FakeClock();
    service = build(new PaymentGateways(gateway));
  });

  it('opens a page that brings the customer back to the shop', async () => {
    const url = await service.open(order);

    expect(url).toBe('https://bank.test/fake-bank-1');
    expect(gateway.requests[0]).toEqual({
      reference: 'order-1',
      purpose: 'Order 1',
      amount: order.amount,
      returnUrl: 'http://shop.test/pay/return/order-1',
      validSeconds: 900,
    });
    expect(payments.rows[0].status).toBe('PENDING');
  });

  it('opens the same page again instead of a second payment', async () => {
    const first = await service.open(order);
    const second = await service.open(order);

    expect(second).toBe(first);
    expect(gateway.requests).toHaveLength(1);
  });

  it('knows nothing about an order nobody tried to pay', async () => {
    expect(await service.settle(subject)).toEqual({
      payment: null,
      changed: false,
    });
  });

  it('charges a payment once, however often it is checked', async () => {
    await service.open(order);
    gateway.state = { kind: 'PAID' };

    const [first, second] = await Promise.all([
      service.settle(subject),
      service.settle(subject),
    ]);
    const third = await service.settle(subject);

    expect([first, second, third].map((step) => step.changed)).toEqual([
      true,
      false,
      false,
    ]);
    expect(third.payment?.status).toBe('CHARGED');
  });

  it('keeps the reason of a payment the bank closed', async () => {
    await service.open(order);
    gateway.state = { kind: 'CLOSED', reason: 'Not enough money on the card' };

    await service.settle(subject);

    expect(payments.rows[0]).toMatchObject({
      status: 'FAILED',
      failReason: 'Not enough money on the card',
    });
  });

  it('waits fifteen minutes and then withdraws the payment', async () => {
    await service.open(order);

    clock.pass(14);
    expect((await service.settle(subject)).payment?.status).toBe('PENDING');

    clock.pass(2);
    const late = await service.settle(subject);
    expect(late.payment?.status).toBe('FAILED');
    expect(late.payment?.failReason).toBe('The payment was not made in time');
    expect(gateway.withdrawn).toEqual(['fake-bank-1']);
  });

  it('keeps waiting while the bank is still busy with a late payment', async () => {
    await service.open(order);
    gateway.refusesToWithdraw = true;
    clock.pass(16);

    expect((await service.settle(subject)).payment?.status).toBe('PENDING');
  });

  it('returns the money of a charged payment only once', async () => {
    await service.open(order);
    gateway.state = { kind: 'PAID' };

    await service.giveBack(subject);
    await service.giveBack(subject);

    expect(gateway.refunded).toEqual([['fake-bank-1', '184.50']]);
    expect(payments.rows[0].status).toBe('REFUNDED');
  });

  it('withdraws a payment nobody has made yet', async () => {
    await service.open(order);

    await service.giveBack(subject);

    expect(gateway.withdrawn).toEqual(['fake-bank-1']);
    expect(gateway.refunded).toEqual([]);
    expect(payments.rows[0].status).toBe('FAILED');
  });

  it('returns money through the bank that took it', async () => {
    await service.open(order);
    gateway.state = { kind: 'PAID' };
    await service.settle(subject);
    const newBank = new FakeGateway('new-bank');

    await build(new PaymentGateways(newBank, [gateway])).giveBack(subject);

    expect(gateway.refunded).toHaveLength(1);
    expect(newBank.refunded).toHaveLength(0);
  });

  it('refuses to guess when the bank is no longer connected', async () => {
    await service.open(order);

    await expect(
      build(new PaymentGateways(new FakeGateway('new-bank'))).settle(subject),
    ).rejects.toThrow('"fake-bank" is not connected');
  });
});
